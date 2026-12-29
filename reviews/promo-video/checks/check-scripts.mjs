// Self-test for the promo-video scripts. Needs ffmpeg, so it runs locally, not in CI.
//
//   node reviews/promo-video/checks/check-scripts.mjs
//
// 1. beats.mjs on a synthetic track: soft clicks every 0.5 s (120 BPM), then a kick from 8 s.
//    It must find 120 BPM within 1, the drop within 0.05 s of 8, and bars 2 s apart from the drop.
// 2. camera.mjs: the clamp never leaves page showing, the zoom floor, the centred punch, and the
//    check command failing a too-close view when run through a symlink (a junction on Windows,
//    which needs no elevation; the step is skipped, with a message, if the system refuses the link).
// 3. qa.mjs probe on the synthetic track's video twin, and qa.mjs edges failing a bare frame between
//    two shots and a short stretch of bare page (on ready films, so HyperFrames is not needed).

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const skill = fileURLToPath(new URL('../../../skills/promo-video/', import.meta.url))
const work = mkdtempSync(join(tmpdir(), 'promo-check-'))
let failures = 0
const check = (ok, label) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
  if (!ok) failures++
}

if (spawnSync('ffmpeg', ['-version']).error) {
  console.log('skip: ffmpeg is not installed')
  process.exit(0)
}

try {
  // A click on every beat; from 8 s a loud 55 Hz kick joins it.
  const track = join(work, 'click.wav')
  const expr = '0.1*sin(2*PI*1000*t)*exp(-60*mod(t,0.5))+gte(t,8)*0.8*sin(2*PI*55*t)*exp(-25*mod(t,0.5))'
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `aevalsrc=exprs='${expr}':s=44100:d=20`, track])
  const gridFile = join(work, 'grid.json')
  execFileSync('node', [join(skill, 'scripts/beats.mjs'), track, '--out', gridFile], { stdio: 'ignore' })
  const grid = JSON.parse(readFileSync(gridFile, 'utf8'))
  check(Math.abs(grid.bpm - 120) <= 1, `tempo ${grid.bpm} BPM is 120 +- 1`)
  check(grid.drop !== null && Math.abs(grid.drop - 8) <= 0.05, `drop ${grid.drop} s is 8 +- 0.05`)
  const gaps = grid.bars.slice(1).map((t, i) => t - grid.bars[i])
  check(gaps.length >= 4 && gaps.every((g) => Math.abs(g - 2) <= 0.034), `bars every 2 s within a frame (${gaps.map((g) => g.toFixed(3)).join(', ')})`)
  check(grid.beats[0] < 1, `intro beats found from ${grid.beats[0]} s`)

  const { view, minZoom, punchFrom, OUT_W, OUT_H } = await import(pathToFileURL(join(skill, 'scripts/camera.mjs')).href)
  const layout = { w: 1440, h: 810, scale: 3 }
  const covers = (v) => v.x <= 0 && v.y <= 0 && v.x + layout.w * layout.scale * v.scale >= OUT_W - 1e-6 && v.y + layout.h * layout.scale * v.scale >= OUT_H - 1e-6
  const corners = [
    [0, 0],
    [1440, 0],
    [0, 810],
    [1440, 810],
    [720, 405],
  ]
  check(
    corners.every(([cx, cy]) => [1.334, 2, 2.8, 3].every((z) => covers(view(cx, cy, z, 430, layout)))),
    'view() covers the frame for every corner and zoom',
  )
  check(Math.abs(minZoom(layout) - 4 / 3) < 1e-9, 'minZoom is 1920 / 1440 for a 16:9 layout')
  const v = view(0, 0, 2.5, 430, layout)
  const p = punchFrom(v)
  check(p.x < v.x - 1 && p.y < v.y - 1 && p.scale > v.scale, 'the punch starts with both near edges off-screen')

  // The CLI, run the way an installed skill runs it: through a symlink, from a folder with a space.
  // A too-close view must fail. A script that silently does nothing would exit 0 here.
  const linked = join(work, 'installed skill')
  let refused = ''
  try {
    symlinkSync(skill, linked, 'junction') // the type only matters on Windows
  } catch (error) {
    refused = error.code
  }
  const close = join(work, 'close.html')
  writeFileSync(close, 'const LAYOUT = { w: 1440, h: 810, scale: 3 };\ncut("#s1", view(720, 405, 9), 0)\n')
  if (refused) console.log(`skip: camera.mjs check through a symlink, the system refused to make one (${refused})`)
  else {
    const camera = spawnSync('node', [join(linked, 'scripts/camera.mjs'), 'check', close])
    check(camera.status === 1 && JSON.parse(camera.stdout || '{"tooClose":[]}').tooClose.length === 1, 'camera.mjs check through a symlink fails a too-close view')
  }

  const film = join(work, 'film.mp4')
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1920x1080:r=30:d=2', '-i', track, '-t', '2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', film])
  const probe = JSON.parse(execFileSync('node', [join(skill, 'scripts/qa.mjs'), 'probe', film], { stdio: ['ignore', 'pipe', 'ignore'] }).toString())
  check(probe.width === 1920 && probe.height === 1080 && probe.fps === 30 && probe.audio === 'aac', 'qa.mjs probe reads size, rate and sound')

  // Two shots on the 2 s film: the first ends a frame early in one page and on the cut in the other.
  const edges = (firstLasts, probeFilm = film) => {
    const shot = (id, start, lasts) => `<video id="${id}" class="clip shot" src="x.mp4" data-start="${start}" data-duration="${lasts}"></video>`
    writeFileSync(join(work, 'index.html'), `<head></head>${shot('s1', 0, firstLasts)}${shot('s2', 1, 1)}`)
    return spawnSync('node', [join(skill, 'scripts/qa.mjs'), 'edges', work, '--film', probeFilm])
  }
  const gap = edges(0.967)
  check(gap.status === 1 && JSON.parse(gap.stdout).gaps.length === 1, 'qa.mjs edges fails a bare frame between two shots')
  check(edges(1).status === 0, 'qa.mjs edges passes shots that meet on the cut')

  // Page over the whole frame for 0.3 s of 2: a small window or missing footage in one short shot.
  const bare = join(work, 'bare.mp4')
  execFileSync('ffmpeg', ['-v', 'error', '-i', film, '-an', '-vf', "drawbox=color=0xff00ff:t=fill:enable='lt(t,0.3)'", '-c:v', 'libx264', '-pix_fmt', 'yuv420p', bare])
  const undrawn = edges(1, bare)
  check(undrawn.status === 1 && JSON.parse(undrawn.stdout).framesNotDrawn >= 7, 'qa.mjs edges fails a short stretch of bare page')
} finally {
  rmSync(work, { recursive: true, force: true })
}
console.log(failures ? `${failures} failed` : 'all passed')
process.exit(failures ? 1 : 0)
