#!/usr/bin/env node
// Checks on a rendered film. Node built-ins only; ffmpeg and ffprobe do the decoding.
//
//   node qa.mjs probe <film.mp4>                          size, frame rate, length, sound
//   node qa.mjs cuts  <film.mp4> --grid grid.json         scene cuts against the bar lines, in frames
//                     [--threshold 8] [--music-offset 0]
//   node qa.mjs sheet <film.mp4> --out sheet.png          contact sheet with each frame's time on it
//                     [--every 1.5] [--cols 5] [--width 480]
//   node qa.mjs edges <project-dir> [--quality draft]     renders a copy on a magenta page and finds any
//                     [--keep] [--film edges.mp4]         frame where a shot does not cover the screen
//
// Each prints JSON on stdout and a one-line verdict on stderr, and exits 1 when its check fails.

import { spawnSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { deflateSync } from 'node:zlib'

// The HyperFrames release this skill was checked against. Pinned so npx never runs an unreviewed one.
const HYPERFRAMES = 'hyperframes@0.9.106'
const MAGENTA_TOLERANCE = 40 // per channel, so video compression of #ff00ff still counts
const EDGE_SCAN_WIDTH = 480 // a quarter of 1080p is enough to see a strip of page
const LABEL_SCALE = 3 // the sheet's digits are 3 x 5 cells, drawn this many pixels per cell
const EDGE_SIDE_SHARE = 0.5 // half a side of page is a shot that does not reach that side
const WHOLE_FRAME_SHARE = 0.5 // half the frame or more is a fade from nothing or missing media; a too-wide view shows ~30% and camera.mjs catches wider
const NOT_DRAWN_FAIL_SHARE = 0.25 // fades in from nothing take ~3% of shot frames; more than this is footage that never loaded
const MAX_GAP_S = 0.5 // a longer stretch with no shot is a scene of its own (devices, a title), not a slip

function fail(message) {
  console.error(`qa: ${message}`)
  process.exit(1)
}

function flag(args, name, fallback) {
  const at = args.indexOf(name)
  return at === -1 ? fallback : args[at + 1]
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { maxBuffer: 2 ** 31, ...options })
  if (result.error) fail(`${command} not found (${result.error.message})`)
  if (result.status !== 0) fail(`${command} ${commandArgs.join(' ')} failed:\n${result.stderr}`)
  return result.stdout
}

function probe(file) {
  const data = JSON.parse(
    run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate', '-of', 'json', file]),
  )
  const video = data.streams.find((s) => s.codec_type === 'video')
  const audio = data.streams.find((s) => s.codec_type === 'audio')
  if (!video) fail(`${file} has no video stream`)
  const [num, den] = video.r_frame_rate.split('/').map(Number)
  return {
    file,
    width: video.width,
    height: video.height,
    fps: Math.round((num / den) * 1000) / 1000,
    duration: Math.round(Number(data.format.duration) * 1000) / 1000,
    video: video.codec_name,
    audio: audio?.codec_name ?? null,
    megabytes: Math.round((Number(data.format.size) / 1e6) * 10) / 10,
  }
}

/** Scene changes from ffmpeg's scdet, each paired with the nearest bar line. */
function cuts(file, args) {
  const gridFile = flag(args, '--grid', '')
  if (!gridFile) fail('cuts needs --grid grid.json from beats.mjs')
  const grid = JSON.parse(readFileSync(gridFile, 'utf8'))
  const offset = Number(flag(args, '--music-offset', 0))
  const bars = grid.bars.map((t) => t + offset)
  const { fps } = probe(file)
  const threshold = flag(args, '--threshold', '8')
  const log = run('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', `scdet=threshold=${threshold},metadata=print:key=lavfi.scd.time:file=-`, '-f', 'null', '-'])
  const times = [...log.toString().matchAll(/lavfi\.scd\.time=([\d.]+)/g)].map((m) => Number(m[1]))
  const rows = times.map((t) => {
    const bar = bars.reduce((best, b) => (Math.abs(b - t) < Math.abs(best - t) ? b : best), Infinity)
    return { cut: Math.round(t * 1000) / 1000, bar: Math.round(bar * 1000) / 1000, frames: Math.round((t - bar) * fps * 10) / 10 }
  })
  const worst = rows.reduce((m, r) => Math.max(m, Math.abs(r.frames)), 0)
  return { file, fps, threshold: Number(threshold), detected: rows.length, worstFrames: worst, offBeat: rows.filter((r) => Math.abs(r.frames) > 1), rows }
}

// 3 x 5 digits, a dot and an "s", for the sheet's time labels.
const GLYPHS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
  '.': '000000000000010', s: '000011100001110',
}

/** Minimal PNG writer: 8-bit RGB, no filtering, one IDAT. */
function png(width, height, rgb) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) rgb.copy(rows, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

/** One frame at time t, scaled to width w, as raw RGB. */
function frameAt(file, t, w, h) {
  return run('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', `scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
}

function sheet(file, args) {
  const out = flag(args, '--out', 'sheet.png')
  const every = Number(flag(args, '--every', 1.5))
  const cols = Number(flag(args, '--cols', 5))
  const tileW = Number(flag(args, '--width', 480))
  const info = probe(file)
  const tileH = Math.round((tileW * info.height) / info.width / 2) * 2
  const gap = 6
  const times = []
  for (let t = 0; t < info.duration - 0.05; t += every) times.push(Math.round(t * 100) / 100)
  const rowsCount = Math.ceil(times.length / cols)
  const W = cols * tileW + (cols + 1) * gap
  const H = rowsCount * tileH + (rowsCount + 1) * gap
  const canvas = Buffer.alloc(W * H * 3, 24)
  times.forEach((t, i) => {
    const frame = frameAt(file, t, tileW, tileH)
    const ox = gap + (i % cols) * (tileW + gap)
    const oy = gap + Math.floor(i / cols) * (tileH + gap)
    for (let y = 0; y < tileH; y++) frame.copy(canvas, ((oy + y) * W + ox) * 3, y * tileW * 3, (y + 1) * tileW * 3)
    // The time in the tile's top-left corner, white on a black box.
    const label = `${t.toFixed(1)}s`
    const boxW = label.length * 4 * LABEL_SCALE + LABEL_SCALE
    for (let y = 0; y < 7 * LABEL_SCALE; y++) for (let x = 0; x < boxW; x++) canvas.fill(0, ((oy + y) * W + ox + x) * 3, ((oy + y) * W + ox + x) * 3 + 3)
    ;[...label].forEach((ch, k) => {
      const bits = GLYPHS[ch]
      for (let gy = 0; gy < 5; gy++)
        for (let gx = 0; gx < 3; gx++)
          if (bits[gy * 3 + gx] === '1')
            for (let py = 0; py < LABEL_SCALE; py++)
              for (let px = 0; px < LABEL_SCALE; px++) {
                const x = ox + LABEL_SCALE + (k * 4 + gx) * LABEL_SCALE + px
                const y = oy + LABEL_SCALE + gy * LABEL_SCALE + py
                canvas.fill(255, (y * W + x) * 3, (y * W + x) * 3 + 3)
              }
    })
  })
  writeFileSync(out, png(W, H, canvas))
  return { file, out, every, tiles: times.length, size: `${W}x${H}`, times }
}

/** The windows in which a `.shot` video is on screen, read from the composition. */
function shotWindows(html) {
  return [...html.matchAll(/<video\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => /class="[^"]*\bshot\b/.test(tag))
    .map((tag) => ({
      id: tag.match(/\bid="([^"]+)"/)?.[1] ?? '?',
      start: Number(tag.match(/data-start="([\d.]+)"/)?.[1]),
      end: Number(tag.match(/data-start="([\d.]+)"/)?.[1]) + Number(tag.match(/data-duration="([\d.]+)"/)?.[1]),
    }))
}

/** Short holes between one shot and the next: a data-duration that stops before the next data-start.
    No shot is on screen there, so the edge test below never looks at those frames. */
function shotGaps(windows, fps) {
  const gaps = []
  let end = -Infinity
  for (const w of [...windows].sort((a, b) => a.start - b.start)) {
    const gap = w.start - end
    if (gap > 0.5 / fps && gap < MAX_GAP_S) gaps.push({ from: Math.round(end * 1000) / 1000, to: w.start, before: w.id })
    end = Math.max(end, w.end)
  }
  return gaps
}

/** Renders the project on a magenta page with every layer but the footage hidden, then looks for magenta. */
function edges(dir, args) {
  const project = resolve(dir)
  const html = readFileSync(join(project, 'index.html'), 'utf8')
  const windows = shotWindows(html)
  if (!windows.length) fail('no <video class="... shot"> in index.html')
  // A copy in the system temp folder holding only the files the page uses, cloned where the disk can.
  const work = mkdtempSync(join(tmpdir(), 'promo-qa-edges-'))
  try {
    const refs = new Set([...html.matchAll(/(?:src|href)="([^"#:]+)"|url\(["']?([^"')#:]+)["']?\)/g)].map((m) => m[1] ?? m[2]))
    for (const ref of refs) {
      const from = join(project, ref)
      if (!existsSync(from)) continue
      mkdirSync(dirname(join(work, ref)), { recursive: true })
      copyFileSync(from, join(work, ref), constants.COPYFILE_FICLONE)
    }
    // Every layer but the footage is hidden: a vignette or scrim darkens the page enough to hide a gap.
    const probeStyle = '<style>html,body{background:#ff00ff!important}#root>.clip:not(video){visibility:hidden!important}</style>'
    writeFileSync(join(work, 'index.html'), html.replace('</head>', `${probeStyle}</head>`))
    const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', HYPERFRAMES_SKIP_SKILLS: '1' }
    // --film reuses a probe render kept by an earlier --keep run.
    const film = flag(args, '--film', '') || join(work, 'edges.mp4')
    // On Windows npx is a .cmd file, which Node cannot start by name: go through cmd.
    const npx = process.platform === 'win32' ? ['cmd', '/d', '/c', 'npx'] : ['npx']
    if (!flag(args, '--film', '')) run(npx[0], [...npx.slice(1), '--yes', HYPERFRAMES, 'render', '--quality', flag(args, '--quality', 'draft'), '-o', 'edges.mp4'], { cwd: work, env, stdio: ['ignore', 'pipe', 'pipe'] })
    const info = probe(film)
    const w = EDGE_SCAN_WIDTH
    const h = Math.round((w * info.height) / info.width / 2) * 2
    const raw = run('ffmpeg', ['-v', 'error', '-i', film, '-vf', `scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    const frameBytes = w * h * 3
    const bad = []
    let judged = 0
    for (let f = 0; f * frameBytes < raw.length; f++) {
      const t = f / info.fps
      // Half a frame inside each window, so the frame a shot starts or ends on is not judged.
      if (!windows.some((s) => t >= s.start + 0.5 / info.fps && t <= s.end - 0.5 / info.fps)) continue
      judged++
      const base = f * frameBytes
      const isPage = (x, y) => {
        const p = base + (y * w + x) * 3
        return raw[p] > 255 - MAGENTA_TOLERANCE && raw[p + 1] < MAGENTA_TOLERANCE && raw[p + 2] > 255 - MAGENTA_TOLERANCE
      }
      // A shot that falls short leaves page along a whole side, so test the outermost line of each side.
      // Magenta inside the footage itself (a pink visualizer) rarely fills a side.
      const side = (points) => points.filter(([x, y]) => isPage(x, y)).length / points.length
      const cols = Array.from({ length: w }, (_, x) => x)
      const rows = Array.from({ length: h }, (_, y) => y)
      const sides = {
        top: side(cols.map((x) => [x, 0])),
        bottom: side(cols.map((x) => [x, h - 1])),
        left: side(rows.map((y) => [0, y])),
        right: side(rows.map((y) => [w - 1, y])),
      }
      let whole = 0
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) whole += isPage(x, y) ? 1 : 0
      const share = whole / (Math.ceil(h / 4) * Math.ceil(w / 4))
      const ranked = Object.entries(sides).sort((a, b) => b[1] - a[1])
      const worstSide = ranked[0]
      // A fade tints every side at once; a shot that falls short leaves at least one side covered.
      const fading = share >= WHOLE_FRAME_SHARE || ranked.at(-1)[1] >= EDGE_SIDE_SHARE
      if (fading || worstSide[1] >= EDGE_SIDE_SHARE)
        bad.push({ t: Math.round(t * 1000) / 1000, fading, share: Math.round(share * 1000) / 1000, side: worstSide[0], sideShare: Math.round(worstSide[1] * 100) / 100 })
    }
    // Page on every side is a shot fading in from nothing, or footage that did not load: look at those
    // by eye. Page along some sides only is the camera showing past the recording.
    const notDrawn = bad.filter((b) => b.fading)
    const pastEdge = bad.filter((b) => !b.fading)
    return {
      project,
      windows,
      framesJudged: judged,
      framesPastEdge: pastEdge.length,
      framesNotDrawn: notDrawn.length,
      // Most frames blank means the footage did not load, so the edge was never really tested.
      footageMissing: notDrawn.length > judged * NOT_DRAWN_FAIL_SHARE,
      notDrawnFrom: notDrawn[0]?.t ?? null,
      notDrawnTo: notDrawn.at(-1)?.t ?? null,
      pastEdge: pastEdge.slice(0, 60),
      gaps: shotGaps(windows, info.fps),
      ...(args.includes('--keep') ? { kept: film } : {}),
    }
  } finally {
    if (!args.includes('--keep')) rmSync(work, { recursive: true, force: true })
  }
}

const args = process.argv.slice(2)
const [command, target] = args
const verdicts = {
  probe: (r) => [`${r.width}x${r.height} at ${r.fps} fps, ${r.duration} s, sound ${r.audio ?? 'none'}, ${r.megabytes} MB`, true],
  cuts: (r) => [`${r.detected} cuts found, worst ${r.worstFrames} frames from a bar line, ${r.offBeat.length} more than 1 frame off`, r.offBeat.length === 0],
  sheet: (r) => [`wrote ${r.out}: ${r.tiles} frames every ${r.every} s, ${r.size}`, true],
  edges: (r) => [
    `${r.framesPastEdge} of ${r.framesJudged} shot frames show the page past the footage edge` +
      (r.footageMissing ? '; FAIL: most shot frames show only the page, so the footage did not load and nothing was tested' : '') +
      (r.framesNotDrawn ? `; ${r.framesNotDrawn} frames (${r.notDrawnFrom} to ${r.notDrawnTo} s) show page on every side: a fade from nothing or missing footage, check by eye` : '') +
      (r.gaps.length ? `; FAIL: no shot on screen ${r.gaps.map((g) => `from ${g.from} to ${g.to} s`).join(', ')}, fix data-duration` : ''),
    r.framesPastEdge === 0 && !r.footageMissing && !r.gaps.length,
  ],
}
const commands = { probe, cuts, sheet, edges }
if (!commands[command] || !target) {
  console.log('usage: qa.mjs probe|cuts|sheet|edges <file-or-dir> [options]  (see the top of this file)')
  process.exit(1)
}
const result = commands[command](target, args)
console.log(JSON.stringify(result, null, 2))
const [line, ok] = verdicts[command](result)
console.error(line)
process.exit(ok ? 0 : 1)
