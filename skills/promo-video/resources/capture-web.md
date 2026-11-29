# Web capture

Footage of a web app comes from the product's own Playwright, driving Chrome, with frames taken by the Chrome DevTools screencast. `templates/capture.spec.ts` is the recorder: copy it into the product's e2e folder and fill in the beats.

## Why the screencast and not Playwright's video

| Recorder | Frame size | Verdict |
| --- | --- | --- |
| Playwright `recordVideo` / `page.screencast` | Scaled to 800 px wide | Too soft for any close-up |
| Chrome `Page.startScreencast` at a 2880 x 1620 viewport, `zoom: 2` | 2880 x 1620, laid out as 1440 x 810 | Cut 2's footage. Sharp to z 2 |
| The same at 4320 x 2430, `zoom: 3` | 4320 x 2430, laid out as 1440 x 810 | Default. Sharp to z 3 |

The screencast sends frames at CSS-pixel size and ignores `deviceScaleFactor`. So the viewport is opened at the full pixel size and the document is zoomed with `document.documentElement.style.zoom`, which keeps the 1440 x 810 desktop layout at 2 or 3 times the pixels.

## Run it

```bash
cp <skill>/templates/capture.spec.ts <repo>/e2e/promo-capture.spec.ts
# fill in stage() and the BEATS block, then:
cd <repo>/frontend
PROMO=1 PROMO_OUT=$P/take1/ PROMO_SCALE=3 npx playwright test promo-capture --project=chromium
cd $P/take1
ffmpeg -f concat -safe 0 -i frames.txt -vf "fps=30,format=yuv420p" -c:v libx264 -crf 16 \
  -g 30 -keyint_min 30 -sc_threshold 0 capture.mp4
cat capture.json        # scale, frames, seconds, fps
```

- `-g 30 -keyint_min 30 -sc_threshold 0` puts a keyframe every second. Without it the renderer can freeze footage between seeks.
- `capture.json` reports the frame rate reached. Chrome sends a frame only when the page repaints, so judge it on a walk that keeps moving. Under 24 fps on a busy walk means the page cannot paint 4320 px fast enough: record with `PROMO_SCALE=2` and keep the camera at z 2 or less.
- `PROMO_AUDIO=<song>.wav` serves that file as every song, if the product plays audio. A visualizer or a progress bar then moves in time with the film's own music.

## Writing the beats

| Do | Why |
| --- | --- |
| `mark('name')` at the start of each beat and at each click | The edit places shots and click rings from `beats.json` |
| `glide()` and `point()` with 20 to 80 steps | The pointer reads as a hand, not a teleport |
| End each beat on a calm second or two | The camera needs a still moment to push in on |
| `cut()` before a reload or slow navigation, `roll()` after `mediaLoaded()` | Footage time stops, so no blank page reaches the film |
| `getByRole` locators that fail loudly | A missed click filmed is a retake later |
| Push live events through `promoEmit()` | A queue or feed changes on cue instead of waiting for a server |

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
