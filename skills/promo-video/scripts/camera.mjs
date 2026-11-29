#!/usr/bin/env node
// Camera maths for a film cut from one 2x or 3x recording, and a check of every camera move in a
// composition. Node built-ins only.
//
//   node camera.mjs view <cx> <cy> <z> [fy] [--layout 1440x810] [--scale 3]
//   node camera.mjs check <index.html> [--layout 1440x810] [--scale 3]
//
// Units. The app is laid out at LAYOUT (say 1440 x 810) and recorded at SCALE times that (2880 x 1620
// at 2x). view(cx, cy, z, fy) puts the layout point (cx, cy) at x 960 and y fy of the 1920 x 1080
// frame, at z output pixels per layout pixel. z = 1920 / 1440 = 1.333 shows the whole window.
// z = SCALE is one recorded pixel per output pixel: any closer and the picture is upscaled and soft.
//
// The clamp keeps the recording covering the whole frame, so no shot shows past its edge. A move
// between two clamped views stays covered: x, y and scale tween with one ease, and "covers the frame"
// (x <= 0, x + w * s >= 1920, the same for y) holds on the straight line between two points that hold it.
//
// `check` reads every view(...) call in a composition. A call on a line containing `cut(` is a cut
// target and also starts PUNCH times closer. A line ending in `// backdrop` is a blurred background
// and may go past SCALE. The composition's own sizes are read from `const LAYOUT = { w, h, scale }`.

import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const OUT_W = 1920
export const OUT_H = 1080
export const PUNCH = 1.07 // cut() lands from 7% closer
export const CAPTION_FY = 430 // a centre this high leaves the bottom third for the caption

/** The transform for a `.shot` (top-left origin) that frames layout point (cx, cy) at zoom z. */
export function view(cx, cy, z, fy = CAPTION_FY, layout = { w: 1440, h: 810, scale: 2 }) {
  const w = layout.w * z
  const h = layout.h * z
  const x = Math.min(0, Math.max(OUT_W - w, OUT_W / 2 - cx * z))
  const y = Math.min(0, Math.max(OUT_H - h, fy - cy * z))
  return { x, y, scale: z / layout.scale }
}

/** Where a layout point lands on screen for a view: for click rings and callouts. */
export function onScreen(cx, cy, v, layout = { scale: 2 }) {
  return { left: v.x + cx * v.scale * layout.scale, top: v.y + cy * v.scale * layout.scale }
}

/** The smallest zoom at which the recording still covers the whole frame. */
export function minZoom(layout) {
  return Math.max(OUT_W / layout.w, OUT_H / layout.h)
}

/** The punch a cut lands from: PUNCH times closer about the frame's centre, so the edges move out. */
export function punchFrom(v) {
  return {
    x: OUT_W / 2 - (OUT_W / 2 - v.x) * PUNCH,
    y: OUT_H / 2 - (OUT_H / 2 - v.y) * PUNCH,
    scale: v.scale * PUNCH,
  }
}

function flag(args, name, fallback) {
  const at = args.indexOf(name)
  return at === -1 ? fallback : args[at + 1]
}

function layoutFrom(args, html = '') {
  const declared = html.match(/const\s+LAYOUT\s*=\s*\{\s*w:\s*([\d.]+)\s*,\s*h:\s*([\d.]+)\s*,\s*scale:\s*([\d.]+)/)
  const [w, h] = (flag(args, '--layout', '') || (declared ? `${declared[1]}x${declared[2]}` : '1440x810'))
    .split('x')
    .map(Number)
  // 3 matches the capture template's default; pass --scale 2 for 2x footage without a LAYOUT line.
  const scale = Number(flag(args, '--scale', declared ? declared[3] : 3))
  return { w, h, scale }
}

/** Every view(...) call in the file, with its zoom against the recording's pixels. */
function check(file, args) {
  const html = readFileSync(file, 'utf8')
  const layout = layoutFrom(args, html)
  const rows = []
  const skipped = []
  let inComment = false
  html.split('\n').forEach((line, i) => {
    // Lines inside an HTML comment describe the camera; they do not move it.
    const opens = line.includes('<!--')
    const closes = line.includes('-->')
    if (inComment || (opens && !closes)) {
      inComment = (inComment || opens) && !closes
      return
    }
    if (/function\s+view\s*\(/.test(line)) return
    // A view built from variables cannot be checked here: list it so it is checked by eye.
    const calls = [...line.matchAll(/\bview\(/g)].length
    const literal = [...line.matchAll(/\bview\(\s*[-\d.]+\s*,\s*[-\d.]+\s*,\s*[\d.]+\s*(?:,\s*[-\d.]+\s*)?\)/g)].length
    if (calls > literal) skipped.push({ line: i + 1, text: line.trim().slice(0, 100) })
    for (const call of line.matchAll(/\bview\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([-\d.]+))?\s*\)/g)) {
      const [cx, cy, z] = [Number(call[1]), Number(call[2]), Number(call[3])]
      const fy = call[4] === undefined ? CAPTION_FY : Number(call[4])
      const v = view(cx, cy, z, fy, layout)
      const isCut = /\bcut\(/.test(line)
      const backdrop = /\/\/\s*backdrop\s*$/.test(line.trim())
      const peak = isCut ? z * PUNCH : z
      // How far the clamp moved the requested point: a big number means the framing is not what was asked.
      const shift = Math.round(Math.hypot(v.x - (OUT_W / 2 - cx * z), v.y - (fy - cy * z)))
      rows.push({
        line: i + 1,
        cx,
        cy,
        z,
        kind: backdrop ? 'backdrop' : isCut ? 'cut' : 'move',
        sourcePxPerOutPx: Math.round((peak / layout.scale) * 1000) / 1000,
        clampShiftPx: shift,
        tooClose: !backdrop && peak > layout.scale + 1e-9,
        // Below this zoom the recording is smaller than the frame and the page shows beside it.
        tooWide: z < minZoom(layout) - 0.001, // 1.333 for 1920 / 1440 is fine
      })
    }
  })
  const judged = rows.filter((r) => r.kind !== 'backdrop')
  const peak = judged.reduce((m, r) => Math.max(m, r.kind === 'cut' ? r.z * PUNCH : r.z), 0)
  return {
    file,
    layout,
    calls: rows.length,
    maxZoom: Math.round(peak * 1000) / 1000,
    maxSourceScale: Math.round((peak / layout.scale) * 1000) / 1000,
    minZoom: Math.round(minZoom(layout) * 1000) / 1000,
    tooClose: judged.filter((r) => r.tooClose),
    tooWide: rows.filter((r) => r.tooWide),
    skipped,
    rows,
  }
}

const args = process.argv.slice(2)
// argv[1] is the path as typed and import.meta.url the real one. Compare real paths: a symlinked
// install (npx skills add), a path with a space, or Windows would otherwise run nothing and exit 0.
const isMain = Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  if (args[0] === 'view') {
    const layout = layoutFrom(args)
    const [cx, cy, z, fy] = args.slice(1, 5).map(Number)
    console.log(JSON.stringify(view(cx, cy, z, Number.isNaN(fy) ? CAPTION_FY : fy, layout)))
  } else if (args[0] === 'check' && args[1]) {
    const report = check(args[1], args)
    console.log(JSON.stringify(report, null, 2))
    console.error(
      `${report.calls} views, closest ${report.maxZoom} (${report.maxSourceScale}x the recording's pixels, cap 1x at z ${report.layout.scale}), ` +
        `${report.tooClose.length} too close, ${report.tooWide.length} too wide to cover the frame (min z ${report.minZoom})` +
        (report.skipped.length ? `, ${report.skipped.length} not checked (not plain numbers): lines ${report.skipped.map((s) => s.line).join(', ')}` : ''),
    )
    process.exit(report.tooClose.length || report.tooWide.length ? 1 : 0)
  } else {
    console.log('usage: camera.mjs view <cx> <cy> <z> [fy] [--layout WxH] [--scale N]\n       camera.mjs check <index.html> [--layout WxH] [--scale N]')
    process.exit(1)
  }
}
