import { expect, test, type Locator, type Page } from '@playwright/test'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/* Footage for the launch film. Copy into the product's e2e folder as `promo-capture.spec.ts`, swap the
   `test` import for the project's own fixture if it has one, and fill in the BEATS section. Not part of
   a normal run:

     PROMO=1 PROMO_OUT=<folder>/ npx playwright test promo-capture --project=chromium

   writes into PROMO_OUT:
     frames/ + frames.txt   the walk, as JPEGs and an FFmpeg concat list (each frame held until the next)
     beats.json             when each beat of the walk starts, in seconds of footage
     capture.json           layout, scale, frame count and the frame rate actually reached
     phone-*.png            phone screens at 3x, if PHONE_SCREENS is filled in

   Then build the clip, with a keyframe every second so the renderer can seek without freezing:
     ffmpeg -f concat -safe 0 -i frames.txt -vf "fps=30,format=yuv420p" -c:v libx264 -crf 16 \
       -g 30 -keyint_min 30 -sc_threshold 0 capture.mp4

   Sharpness. Chrome's screencast sends frames at CSS-pixel size and ignores deviceScaleFactor, so the
   page is opened SCALE times bigger with the whole document zoomed SCALE times. It still lays out as
   the LAYOUT desktop, but every frame has SCALE times the pixels, which the edit's close-ups need.
   SCALE 3 (4320 x 2430) lets the camera go to z 3 before the picture softens. If capture.json reports
   under 24 fps, the page is too heavy for 3x: record at PROMO_SCALE=2 and keep the camera at z 2 or less.

   Time. Footage time is the wall clock, and it stops while `rolling` is off: cut() before a reload or a
   slow navigation and roll() once the page is ready, so the film never shows a blank page. */

test.skip(!process.env.PROMO, 'Set PROMO=1 to record the promo footage.')

const OUT = process.env.PROMO_OUT ?? fileURLToPath(new URL('../test-results/promo/', import.meta.url))
const [LAYOUT_W, LAYOUT_H] = (process.env.PROMO_LAYOUT ?? '1440x810').split('x').map(Number) as [number, number]
const SCALE = Number(process.env.PROMO_SCALE ?? 3)
const W = LAYOUT_W * SCALE
const H = LAYOUT_H * SCALE
// Optional: a WAV served as every song, for a player or visualizer that should move with the film's music.
const AUDIO = process.env.PROMO_AUDIO ?? ''
const MIN_FPS = 24 // below this the walk reads as stutter; drop to SCALE 2

/** Waits until every image on screen has loaded, so no beat starts on empty boxes. */
async function mediaLoaded(page: Page) {
  await page.waitForFunction(() =>
    Array.from(document.images)
      .filter((image) => {
        const box = image.getBoundingClientRect()
        return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight
      })
      .every((image) => image.complete && image.naturalWidth > 0),
  )
}

/** Moves the pointer in LAYOUT coordinates, the way the page is laid out. */
async function glide(page: Page, x: number, y: number, steps = 30) {
  await page.mouse.move(x * SCALE, y * SCALE, { steps })
}

/** The pointer onto the middle of an element, slowly enough to read as a hand moving. */
async function point(page: Page, target: Locator, steps = 30) {
  const box = await target.boundingBox()
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps })
}

/** Everything every page in the walk shares: invented data, stand-in names, a fixed theme.
    Footage only ever shows invented data. Point the routes at the project's own fixtures. */
async function stage(page: Page) {
  // FILL: route the API to invented fixtures (no real accounts, emails, paths or keys on screen), e.g.
  //   await page.route('**/api/library', (route) => route.fulfill({ json: inventedLibrary }))
  if (AUDIO) {
    const body = readFileSync(AUDIO)
    // FILL: the route the player streams songs from.
    await page.route('**/stream/**', (route) => route.fulfill({ contentType: 'audio/wav', body }))
  }
  await page.addInitScript(() => {
    // FILL: settings the walk should start from (theme, layout, signed-in name), e.g.
    //   localStorage.setItem('theme', 'dark')
    //
    // A stand-in for the page's live feed (EventSource), so the walk can push events on cue with
    // window.promoEmit(json). Delete if the product has no live feed.
    const streams: EventTarget[] = []
    class PromoEvents extends EventTarget {
      readyState = 1
      onopen: ((event: Event) => void) | null = null
      onmessage: ((event: MessageEvent) => void) | null = null
      constructor(readonly url: string) {
        super()
        streams.push(this)
        setTimeout(() => this.onopen?.(new Event('open')), 30)
      }
      close() {
        this.readyState = 2
      }
    }
    Object.assign(window, {
      EventSource: PromoEvents,
      promoEmit: (data: string, type = 'message') => {
        for (const stream of streams) {
          const event = new MessageEvent(type, { data })
          stream.dispatchEvent(event)
          if (type === 'message') (stream as PromoEvents).onmessage?.(event)
        }
      },
    })
  })
}

test('promo footage', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The screencast is a Chrome DevTools feature.')
  test.setTimeout(240_000)
  await page.setViewportSize({ width: W, height: H })
  mkdirSync(OUT, { recursive: true })
  await stage(page)
  await page.addInitScript((zoom) => {
    document.documentElement.style.zoom = String(zoom)
  }, SCALE)

  // FILL: the first screen of the walk.
  await page.goto('/')
  await mediaLoaded(page)
  await glide(page, LAYOUT_W * 0.8, LAYOUT_H * 0.85, 1)
  await page.waitForTimeout(800)

  // Chrome sends a frame on each repaint. Each is saved with its time, so the concat list holds it
  // until the next one.
  const frames = `${OUT}frames/`
  rmSync(frames, { recursive: true, force: true })
  mkdirSync(frames, { recursive: true })
  const shots: { file: string; at: number }[] = []
  let rolling = false
  let kept = 0
  let since = 0
  const clock = () => kept + (rolling ? Date.now() / 1000 - since : 0)
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
    void cdp.send('Page.screencastFrameAck', { sessionId })
    if (!rolling) return
    const file = `${String(shots.length).padStart(5, '0')}.jpg`
    writeFileSync(`${frames}${file}`, Buffer.from(data, 'base64'))
    shots.push({ file, at: clock() })
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W, maxHeight: H })
  const cut = () => {
    kept = clock()
    rolling = false
  }
  const roll = () => {
    since = Date.now() / 1000
    rolling = true
  }
  const beats: Record<string, number> = {}
  const mark = (name: string) => {
    beats[name] = Math.round(clock() * 100) / 100
  }
  roll()

  // ===== BEATS =====================================================================================
  // One block per feature the brief names, in film order, each ending on a calm second or two the edit
  // can hold on. mark() the moment each beat starts and each click lands: the edit cuts and rings from
  // these. Use getByRole locators; a beat that cannot find its element should fail, not film a miss.
  //
  // FILL, for example:
  //
  //   // 1 · The library: a wall of covers, the pointer drifting across.
  //   mark('library')
  //   await page.waitForTimeout(900)
  //   await glide(page, 300, 330, 20)
  //   await glide(page, 1180, 330, 80)
  //
  //   // 2 · Open an album and play it.
  //   const album = page.getByRole('link', { name: /Glass Garden/ }).first()
  //   await point(page, album, 20)
  //   mark('album')
  //   await album.click()
  //   await mediaLoaded(page)
  //   const playAll = page.getByRole('button', { name: 'Play all' }).first()
  //   await point(page, playAll, 24)
  //   mark('play')
  //   await playAll.click()
  //   await page.waitForTimeout(1300)
  //
  //   // 3 · A different layout needs a reload: hide it.
  //   cut()
  //   await page.evaluate(() => localStorage.setItem('layout', 'room'))
  //   await page.goto('/')
  //   await mediaLoaded(page)
  //   roll()
  //   mark('room')
  //   await page.waitForTimeout(3000)
  // =================================================================================================

  mark('end')
  cut()
  await cdp.send('Page.stopScreencast')
  expect(shots.length, 'no frames were recorded').toBeGreaterThan(0)
  writeFileSync(`${OUT}beats.json`, `${JSON.stringify(beats, null, 2)}\n`)
  const list = shots.map((shot, i) => {
    const next = shots[i + 1]?.at ?? kept
    return `file 'frames/${shot.file}'\nduration ${(next - shot.at).toFixed(4)}`
  })
  writeFileSync(`${OUT}frames.txt`, `${list.join('\n')}\nfile 'frames/${shots.at(-1)!.file}'\n`)
  const fps = Math.round((shots.length / kept) * 10) / 10
  writeFileSync(
    `${OUT}capture.json`,
    `${JSON.stringify({ layout: { w: LAYOUT_W, h: LAYOUT_H }, scale: SCALE, width: W, height: H, frames: shots.length, seconds: Math.round(kept * 100) / 100, fps }, null, 2)}\n`,
  )
  // Chrome only sends a frame when something repaints, so a still page lowers this. Judge it on a walk
  // that keeps moving; a low number there means the page cannot paint 4320 px fast enough.
  if (fps < MIN_FPS) console.warn(`promo: ${fps} fps at ${SCALE}x. Re-record with PROMO_SCALE=2 if the walk stutters.`)
})

/* Phone screens as stills at 3x, for a devices scene. Screenshots honour deviceScaleFactor, unlike the
   screencast. Delete this block if the product has no phone layout. */
const PHONE_SCREENS: [name: string, path: string][] = [
  // FILL: ['phone-home', '/'], ['phone-library', '/library'],
]
test.describe('phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  for (const [name, path] of PHONE_SCREENS) {
    test(name, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium')
      await stage(page)
      await page.goto(path)
      await mediaLoaded(page)
      await page.waitForTimeout(1200)
      mkdirSync(OUT, { recursive: true })
      await page.screenshot({ path: `${OUT}${name}.png` })
    })
  }
})
