# Measure

## Contents

- [Lab and field](#lab-and-field)
- [What to report for a gesture](#what-to-report-for-a-gesture)
- [One interaction](#one-interaction)
- [Harness](#harness)
- [Memory](#memory)
- [Worked example](#worked-example)
- [A long frame](#a-long-frame)
- [Flicker](#flicker)
- [Name the work](#name-the-work)
- [Smallest sampler](#smallest-sampler)

Record the moment a person feels, in a way you can run again. DevTools explains a trace. A quoted before and after comes from the harness below, with DevTools closed. Opening DevTools changes the cost.

Thresholds for this skill live here.

| Name | Value | Use |
| --- | --- | --- |
| One frame at 60 Hz | about 16.7 ms | Smoothness of a gesture |
| Long task | over 50 ms on the main thread | Responsiveness. Blocking time is the part past 50 ms. |
| Long animation frame | render update past 50 ms | Field diagnosis. Includes style and layout, and names scripts over 5 ms. Chrome and Edge 123+ only. |
| INP | 200 ms or under is good | Interaction to the next paint. A page view reports its longest interaction, minus one outlier per 50 interactions. The score is the 75th percentile of page views. |

INP has three phases: input delay (the main thread was busy), processing (your handler), presentation (style, layout, paint). Fix the phase you measured. A worker does nothing for a presentation delay. One click or one key splits into those three numbers below. A pan stays on frame gaps.

## Lab and field

Field data tells you which interaction real people hit. Lab data tells you whether your change moved that interaction.

- Field: INP with attribution, and long animation frames. Long tasks alone say "somewhere in this document" and stop before paint.
- Lab: a scripted gesture on a fixed document, fixed window, fixed device pixel ratio. Lighthouse does not perform the gesture, so it cannot be the lab.

## What to report for a gesture

Record the gap between paints with `requestAnimationFrame`. If the main thread is busy for 300 ms, the next gap is 300 ms. That is the stall a person feels. An editor tick, or `setInterval`, is a different clock.

Report all of these. Average fps is `frames / total time`, so one hitch pulls it down. A mean of the fps samples hides that hitch.

| Number | Why it is here |
| --- | --- |
| Average fps | Did the gesture keep up, hitches included |
| p95 frame gap | How the bad frames feel |
| Worst frame | The stall |
| Dropped frames | A gap longer than 1.5 ticks of that screen. A fixed 33 ms (two 60 Hz frames) is four ticks at 120 Hz. On one 120 Hz run that bar counted 0 while 25 ms gaps went past. |
| Duration and frame count | So the fps has a denominator |

Nearest-rank percentile: sort the gaps, rank `ceil(p/100 * n) - 1`, clamp to the array. Say which method you used so the next run matches.

The sampler's first interval starts before the loop is running. Leave that interval out of the numbers.

Leaving it out does not keep setup out of the recording. On one PDF canvas the bench mounted 5,000 shapes and started sampling in the same tick. The mount was a 482 ms React commit. It landed inside the recording on one setup (worst frame 580 ms) and inside the discarded interval on the other. Wait until the canvas is quiet, then record: two frames in a row under 50 ms, and give up after 3 seconds so a canvas that never settles still gets a row. That row's worst frame includes the busyness. A fixed sleep is the wrong wait. It is too short for a large open and wasted on a small one.

State the sampler's own time. A sampler that does real work is part of the number.

## One interaction

A pan is frame gaps. One click or one key is an Event Timing entry: input delay, processing, and presentation as separate numbers. Source: the Event Timing editor's draft. The API is in Chrome, Edge, Firefox, and Safari 26.2 and later (Baseline since December 2025), so this measurement is not Chromium only.

Drive it through the browser's input path (the test runner's mouse or keyboard). `dispatchEvent` is not trusted, and the spec ignores it. `pointermove` and `wheel` are not entries, so a pan is not this measurement. The script that watches every key is in [typing.md](./typing.md). To split one key press, use the one below. The grid script stays in [grids.md](./grids.md). A burst stays in [streams.md](./streams.md). Audio and video stay in [audio-video.md](./audio-video.md).

The observer drops a duration under 16 ms, and `duration` is rounded to the nearest 8 ms. That 16 ms is this API's reporting floor, not the frame row in the table above. A fast gesture the frame sampler saw can be absent here. `buffered: true` only replays entries that already beat the default 104 ms cutoff. Start the observer before the input, and leave buffered off.

A click is several entries with one `interactionId` (`pointerdown`, `pointerup`, `click`). Keep the longest `duration`. `interactionId` 0 is not an interaction. Take the handler time from every entry that ended at the same paint, not from the longest entry alone. `pointerup` starts before `click` and both wait for one paint, so on its own `pointerup` shows a 60 ms `click` handler as 0 ms of processing and 64 ms of presentation. The entry is queued after the paint, so the stop function waits two frames and then a second. Either wait alone loses entries. Two frames can pass before the paint reaches the screen, and a fixed wait can run out during a slow handler. A hidden tab gets no frames, so it stops waiting for them after 5 seconds or a little more. If it caught nothing it says so. That is a fast gesture, a script that stopped too early, or a tab that did not paint. Rounding can leave the three phases a few milliseconds off `duration`. Leave that gap.

```ts
// One trusted click or key. Call before the input.
// Call the returned function after the gesture, and await it.
export function startInteractionSplit(
  onSplit: (split: {
    name: string
    inputDelay: number
    processing: number
    presentation: number
  }) => void,
): () => Promise<void> {
  const entries: PerformanceEventTiming[] = []
  const keep = (list: PerformanceEntryList) => entries.push(...list.filter(isEventTiming))
  const observer = new PerformanceObserver((list) => {
    keep(list.getEntries())
  })
  // TypeScript's DOM types leave out durationThreshold.
  const options: PerformanceObserverInit & { durationThreshold: number } = {
    type: 'event',
    durationThreshold: 16,
  }
  observer.observe(options)
  return async () => {
    const painted = await afterPaint()
    keep(observer.takeRecords())
    observer.disconnect()
    let best: PerformanceEventTiming | undefined
    for (const entry of entries) {
      if (entry.interactionId === 0) continue
      if (!best || entry.duration > best.duration) best = entry
    }
    if (!best) {
      console.warn(
        painted
          ? 'startInteractionSplit: recorded no entries. Under 16 ms, no input, or a paint over a second late.'
          : 'startInteractionSplit: recorded no entries. The tab painted no frame, so this is not a result.',
      )
      return
    }
    // `pointerup` and `click` end at the same paint, and so do `keydown` and
    // `input`. The longest entry is often the one with no handler, so take the
    // handler time from every entry that ended at that paint.
    const end = best.startTime + best.duration
    const frame = entries.filter((e) => Math.abs(e.startTime + e.duration - end) <= 8)
    const first = Math.max(best.startTime, Math.min(...frame.map((e) => e.processingStart)))
    const last = Math.max(...frame.map((e) => e.processingEnd))
    onSplit({
      name: best.name,
      inputDelay: first - best.startTime,
      processing: last - first,
      presentation: Math.max(0, end - last),
    })
  }
}

// Entries are queued after the paint they describe. Resolves false if the tab
// painted no frame in 5 seconds, which is what a hidden tab does.
export async function afterPaint(): Promise<boolean> {
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
  const twoFrames = new Promise<boolean>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))
  })
  const painted = await Promise.race([twoFrames, wait(5000).then(() => false)])
  await wait(1000)
  return painted
}

function isEventTiming(entry: PerformanceEntry): entry is PerformanceEventTiming {
  return entry.entryType === 'event'
}
```

## Harness

- Script the gesture. Hand runs drift: a window moved, a run started warm by accident.
- One fresh page per configuration when the flags change what the first byte does. Set the flags before load.
- Quoted frame numbers are headed. New headless does paint: `--headless` or `--headless=new` on the Chrome binary creates the window and does not show it. Since Chrome 132 that is the only headless mode in that binary.
- New headless is not the quoted run. A Chrome 153 `--headless=new` trace on macOS, 2026-10-21, still paused BeginFrames for about a second before first paint. Where there is no display, the GPU stays off unless you turn it on, so the paint cost changes. Smoke-test there if you want. Publish the headed rerun.
- `chrome-headless-shell` is the old browser. Its `beginFrame` interval defaults to 60 Hz, a number you set, and that control is not in new headless.
- Headless rechecked 2026-10-22: Chrome headless docs, CDP `HeadlessExperimental.beginFrame`, Chrome's headless GPU note, Chromium issue 575939921.
- Write down machine, browser, window size, device pixel ratio, and production or dev. A dev build is a different program. Quote production, or say you didn't. Run the gesture at 1x and at 2x and say which bottleneck each shows. Writing the ratio down is not a substitute for the second run. On one PDF canvas with 10,000 shapes, stock at 2x was 49 fps and 107 dropped frames, and `LayerTreeHost::WaitForCommitCompletion` was 2159 ms of self time inside the long gaps, because the bitmaps were four times the pixels. At 1x, before the swap moved out of React, stock beat the optimised path. That re-render is in the react-performance skill, `resources/rendering.md`.
- Wait for a quiet canvas before the timer starts. Two frames in a row under 50 ms, then record. Give up after 3 seconds. The first-interval rule above is why.
- Assert the app booted, including the global the script needs, within a few seconds, before the gesture. Close the browser context in `finally`. If a set fails, stop. Do not walk the rest of the matrix. One measure script used Playwright's default 30 second wait, closed the context only on the success path, and on failure tried twice and then continued. A blank app keeps opening windows that way.
- CPU throttle is a way to see a phone-class main thread. Keep throttled runs in their own column.
- Five runs, one at a time. Publish the median of the runs, and the worst run. Five is the count whose median Lighthouse score is twice as stable as one run, and that doc says to use an aggregate (the median, or the min and the max) instead of one run. Five is a starting count for variance, not a proof that a small delta is real. Lighthouse still does not perform the gesture. Checked 2026-10-22: Lighthouse `docs/variability.md`.
- On one 20 second camera path, run-to-run noise was about 5%. That band is that path. Measure your own. Do not treat 5%, or five runs, as a universal constant. Publish a delta only outside the band you measured.
- Cold and warm are separate columns. A warm second pass can look like an optimization. The Phase 1a "shapes made it faster" result was a warm run compared with a cold one.
- Give each run a token. Async work from the previous document must not be able to write the next run's timings.
- Count what the app kept. A host that silently drops creates past a cap will make two rows identical.
- Close your own measuring UI for the quoted run, or subtract it. A panel that re-renders several times a second is in the trace.
- Keep a counter-metric. Load time, gesture frame time, and memory move apart. A win on one that loses on another is not a win until you say so.

## Memory

The JS heap is one store. After you move pixels into blobs or decoded bitmaps, the heap can look cured while the tab is still huge.

| Store | What it sees | Trap |
| --- | --- | --- |
| `performance.memory` | The JS heap plus `ArrayBuffer` bytes, in Chromium. Not blobs or decoded bitmaps | Not in Safari or Firefox. Which reading you get is the next table. Say which. Do not invent a number. |
| Renderer resident set | Blobs, decoded bitmaps, the whole process | Read it from outside the page (`ps`, or the browser's process list). The page can flatter itself. |
| `performance.measureUserAgentSpecificMemory` | A real breakdown | Needs cross-origin isolation. One reading can take from under a second to many seconds. Useless as a live readout. |

`performance.memory` on Chromium main, fetched 2026-10-22 (`memory_info.cc`, `window_performance.cc`, `content_switches.cc`). `--enable-precise-memory-info` is still that switch, and it still skips both the buckets and the cache. MDN marks it deprecated and non-standard, Chromium only.

| Process | Reading |
| --- | --- |
| `--enable-precise-memory-info` | Current heap on every read. No buckets, no cache. Use this when the quoted delta has to move during the gesture. |
| Locked to one site, flag off. Desktop Chrome does this by default. | Unbucketed, then cached for 50 ms, so a spike inside that window does not show. That 50 ms is Chromium's cache, not the long-task row. |
| Not locked to one site: low-end Android, WebView, `--single-process` | 100 buckets, first about 10 MB, top about 4 GB, cached for 20 minutes. This is the reading that barely moves. |

The flag wins over the other two rows.

Also count the decoded size you would hold if every item were sharp at once. That number is not bytes resident. It is the bill a pan can pull in.

## Worked example

One tldraw PDF canvas, 200 pages, headed Chromium, 1400 by 900 at 2x, 2026-10-22. One app, one machine. Not a budget. Four switches: draw only nearby pages, match bitmap scale to zoom, draw in a worker, release far pages.

| Setup | First page | Gesture |
| --- | --- | --- |
| none | 16.9 s | 54 fps, p95 33 ms |
| nearby only | 197 ms | 37 fps, p95 84 ms |
| worker only | 15.5 s | 55 fps, heap 0.06 GB |
| all four | 202 ms | 60 fps, 0 dropped, heap 0.06 GB |

Nearby-only moved the work from load onto the pan. The worker is what made that pan free. Release and zoom-scale are what kept memory flat. Each one alone was worse or useless. The heap looked cured on the worker path because the bytes were blobs. Process resident set was the number that still grew.

The "0 dropped" cell used a fixed 33 ms bar. On the 120 Hz run the next day, the same all-four path, judged at 1.5 ticks, dropped 1 frame cold and 2 warm out of about 2400.

## A long frame

No fix for a long frame until a trace names what the main thread did inside it, as self time by event name. For the JavaScript, a CPU profile with self time and callers.

The script that explained one 580 ms frame finds `requestAnimationFrame` gaps over a fixed 25 ms and sums the self time of events inside each gap. That 25 ms is the script's cutoff. It is not the 1.5-tick dropped-frame row above.

On that run the guess was paint under 5,000 shapes, so the page got `will-change: transform`. The frame did not move. Dropped frames went from about 17 to about 63 in both setups. The change was reverted the same hour.

## Flicker

A flicker is a count. Capture every composited frame (CDP `Page.startScreencast`) and scan for a frame whose change is undone on the next, or for the canvas colour showing in a region that had content. Log DOM mutations with timestamps so a flash lines up with its cause.

One PDF canvas, Chrome's screencast at 58 fps, on a 200 page pan: 127 one-frame jumps in how much of the page column was canvas colour. 53 jumped by 0.1 or more, a page going blank, and 11 of those by more than half the column. After the swap waited for decode, one jump still passed 0.1, and the page was drawn in all three frames of it. A scan for "the drawing went dark" did not separate the before and after on that pan. A 60 fps screen recording of the short document showed blanks of 3 to 4 frames at the two zoom steps. Watching a recording is how you notice it. The count comes from the composited frames.

## Name the work

One `performance.measure` per unit of work. The facts go in the name (`pdf:render p12 sharp 2x aborted`) and the rest goes in `detail`. Marks for the swap and the release. Do not mark work that runs on every frame of a camera move. It fills the track. Dev and test only. A production build has none of the names. Check the bundle.

A `PerformanceObserver` with `buffered: true` reads them back for a panel. The browser does not trim its measure timeline. Clear measures by name past a cap, or the timeline grows for the life of the tab. One panel kept the first 1,000 jobs, so a longer path loses the end. The log that clears the timeline keeps a wider window and, past that, drops the start.

## Smallest sampler

```ts
// Gaps between paints. Call the returned function to stop, two frames after
// the gesture. A gap still open when you stop is not reported.
// Leave out the first interval. It starts before the loop is running.
// That does not exclude setup. Wait for a quiet canvas first. See above.
export function startFrameSampler(onGap: (gapMs: number) => void): () => void {
  let last = performance.now()
  let handle = 0
  const tick = (now: number) => {
    onGap(now - last)
    last = now
    handle = requestAnimationFrame(tick)
  }
  handle = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(handle)
}

export function fpsFrom(frameMs: number[]): number {
  const total = frameMs.reduce((sum, ms) => sum + ms, 0)
  if (frameMs.length === 0 || total <= 0) return 0
  return (frameMs.length / total) * 1000
}
```
