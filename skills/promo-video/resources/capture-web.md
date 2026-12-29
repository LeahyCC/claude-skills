# Web capture

Footage of a web app comes from the product's own Playwright, driving Chrome, with frames taken by the Chrome DevTools screencast. `templates/capture.spec.ts` is the recorder: copy it into the product's e2e folder and fill in the beats.

## Why the screencast and not Playwright's video

| Recorder | Frame size | Verdict |
| --- | --- | --- |
| Playwright `recordVideo` or `page.screencast.start()` with its defaults | Viewport scaled down to fit 800 x 800 (1440 x 810 comes out 800 x 450) | Too soft for a close-up. With `size` at 4320 x 2430 both record full, sharp frames at about 25 fps, but neither gives the footage clock and beat marks the recorder keeps |
| Chrome `Page.startScreencast` at a 2880 x 1620 viewport, `zoom: 2` | 2880 x 1620, laid out as 1440 x 810 | Cut 2's footage. Sharp to z 2 |
| The same at 4320 x 2430, `zoom: 3` | 4320 x 2430, laid out as 1440 x 810 | Default. Sharp to z 3 |

The screencast sends frames at CSS-pixel size and ignores `deviceScaleFactor`. So the viewport is opened at the full pixel size and the document is zoomed with `document.documentElement.style.zoom`, which keeps the 1440 x 810 desktop layout at 2 or 3 times the pixels.

What the zoom does not change: media queries and `vh` / `dvh` units still see the 4320 x 2430 window. Wide-screen styles (`2xl:` and up) can switch on, and full-height panels and artwork grow. Compare one frame of the take with a `page.screenshot` at a real 1440 x 810 viewport and `deviceScaleFactor: 3`. Where they differ, pin that style in `stage()` with an injected stylesheet, or accept it if it still looks like the product.

## Run it

```bash
cp <skill>/templates/capture.spec.ts <repo>/e2e/promo-capture.spec.ts
# fill in stage() and the BEATS block, then run it the way the repo runs its own e2e tests:
cd <repo>/frontend
PROMO=1 PROMO_OUT=$P/take1/ PROMO_SCALE=3 npx playwright test promo-capture --project=chromium
cd $P/take1
ffmpeg -f concat -safe 0 -i frames.txt -t "$(node -p "require('./capture.json').seconds")" \
  -vf "fps=30,format=yuv420p" -c:v libx264 -crf 16 -g 30 -keyint_min 30 -sc_threshold 0 capture.mp4
cat capture.json        # scale, frames, seconds, fps overall and per beat
```

- **Test stack.** Read the repo's testing docs first. Use its isolated test stack and the variables it names for the base URL and the stack's project name (Musimo: `PLAYWRIGHT_BASE_URL` and `MUSIMO_CI_PROJECT`), and take the stack down afterwards. Never point the recorder at the user's live instance.
- `-g 30 -keyint_min 30 -sc_threshold 0` puts a keyframe every second. Without it HyperFrames warns of sparse keyframes and its preview seeks slowly; the render itself is not affected. `-t` cuts the clip to the recorded length; without it the concat list holds the last frame a few seconds more.
- `capture.json` gives the frame rate overall and for each beat (`fpsPerBeat`). Chrome sends a frame only when the page repaints, so a still beat is low by nature. Judge the beats where the pointer glides or the page moves: under 20 fps there reads as stutter. Record that walk again with `PROMO_SCALE=2` and keep the camera at z 2 or less. In the fresh Musimo run at 3x, gliding over the album wall ran 15 to 18 fps per 2 s window.
- `PROMO_AUDIO=<song>.wav` serves that file as every song, if the product plays audio. A visualizer or a progress bar then moves in time with the film's own music.

## Writing the beats

| Do | Why |
| --- | --- |
| `mark('name')` at the start of each beat and at each click | The edit places shots and click rings from `beats.json` |
| `glide()` and `point()` with 20 to 80 steps | The drawn pointer (the screencast leaves out the real one) moves like a hand, not a teleport |
| End each beat on a calm second or two | The camera needs a still moment to push in on |
| `cut()` before a reload or slow navigation, `roll()` after `mediaLoaded()` | Footage time stops, so no blank page reaches the film |
| `getByRole` locators that fail loudly | A missed click filmed is a retake later |
| Push live events through `promoEmit(json, type)` | A queue or feed changes on cue instead of waiting for a server. Use the event type and payload the app's own feed sends (Musimo: type `change`, `{kind: 'job.updated', payload}`) |
| Click into a region before its keyboard shortcut | A shortcut that only works with focus in a panel (Musimo's V on the stage) does nothing otherwise |

Record the walk in the order of the brief, with each beat 1.5 to 2 times longer than its shot in the film. The edit trims; it cannot add.

## Stand-in data

- Route every API call the walk makes to invented fixtures in `stage()`. Reuse the repo's own screenshot or demo fixtures when they exist (Musimo: `e2e/showcase-fixtures.ts`).
- Invent names that read as people, not as testers: Maya, Sam, Jules, Theo. Invent catalog items the product could hold. No real artist, customer or company unless the README uses them.
- Make what the walk creates (accounts, listeners) on the isolated test stack, never the live one.

## Phone screens

Phone stills come from `page.screenshot` at a 390 x 844 viewport with `deviceScaleFactor: 3` (screenshots honour the scale, unlike the screencast). Fill `PHONE_SCREENS` with four screens for the devices scene. Name the files `phone-1.png` to `phone-4.png` in the film folder.

## Check the take

```bash
node <skill>/scripts/qa.mjs probe $P/take1/capture.mp4
node <skill>/scripts/qa.mjs sheet $P/take1/capture.mp4 --every 1 --out $P/take1/sheet.png
```

Read the sheet. Re-record on a layout jump, a missed click, a loading spinner, or anything private on screen.
