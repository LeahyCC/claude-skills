# Render and check

## Render

```bash
cd $P
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_SKIP_SKILLS=1
npx --yes hyperframes@0.9.106 lint
npx --yes hyperframes@0.9.106 check          # read it; see the note below
npx --yes hyperframes@0.9.106 render --quality high -o renders/film.mp4
```

- `hyperframes check` reports `text_occluded` on the word reveals: each word starts below its `.line`, which clips it, and the checker reads that as covered text. Those errors are false. Any other `check` error is real: fix it.
- Skip `hyperframes init`: it refuses a folder that already holds files, and the render only needs `index.html`.
- The three environment variables turn off telemetry and the skills download on every call.
- For anything confidential, vendor GSAP and the font into the folder, so no remote `<script>`, font or media remains.
- A preview while editing: `npx --yes hyperframes@0.9.106 snapshot . --at 8.2,12.5,30.2` saves those moments as PNGs in seconds.

## Measure

| Check | Command | Pass |
| --- | --- | --- |
| Size, rate, length, sound | `node scripts/qa.mjs probe renders/film.mp4` | 1920x1080, 30 fps, 35 to 45 s, audio present |
| Cuts on the bars | `node scripts/qa.mjs cuts renders/film.mp4 --grid grid.json` | No detected cut more than 1 frame from a bar line |
| A cut hidden by a flash | `npx --yes hyperframes@0.9.106 measure cuts renders/film.mp4` | The end-card cut appears on its bar |
| Footage edge | `node scripts/qa.mjs edges .` | 0 shot frames past the footage edge, no gap between shots |
| Zoom and clamp | `node scripts/camera.mjs check index.html` | 0 too close, 0 too wide |
| Contact sheet | `node scripts/qa.mjs sheet renders/film.mp4 --every 1.5 --out renders/sheet.png` | Read it (below) |

How each check works, and what it misses:

- `qa.mjs cuts` runs ffmpeg's `scdet` (threshold 8) and pairs each detected cut with the nearest bar. A cut that lands under a flash and blur can score below the threshold and go unseen: cut 2's 24.03, 30.03 and 34.03 cuts are not detected. Those cuts take their times from `BAR[i]`, so check them in the composition. A scene change inside a shot (a visualizer preset) shows up here as an off-bar cut: move the shot (edit.md, Cuts).
- `hyperframes measure cuts` lists every change on screen, word reveals and moving footage included (26 for the fresh Musimo film). Use it only to find a cut `scdet` missed, by its time.
- `qa.mjs edges` renders a copy of the film on a magenta page with every layer but the footage hidden (a vignette or scrim can darken a gap past the test), then tests every shot frame's four outermost lines. Half a side of magenta is a shot that does not reach that side. A frame that is half magenta or more, or magenta on every side, is a shot fading in from nothing (the cold open's first frames) or footage that failed to load: look at those by eye. If more than a quarter of the shot frames are like that, the footage did not load and the check fails, since nothing was tested. Tested by framing one shot at z 1.1: the frames from that cut are flagged, page along the right and the bottom. It also reads the shots' times and fails when one ends less than half a second before the next starts: a bare frame there passes every other check. It does not check the gap from the last shot to the devices or the end card.
- `camera.mjs check` reads the `view(...)` calls written with plain numbers, so it covers what the composition asks for, including the punch. A view built from variables is listed as not checked: check those by eye, or write the numbers in. It cannot see a transform set some other way.

## Read the contact sheet

Every tile has its time in the corner. Look for:

- **Captions** fully on screen and readable, none cut by the frame or covered by a ring.
- **The logo** is the product's own, in the cold open and on the end card.
- **The end card** shows the URL, spelled right, for at least 3 seconds.
- **Product state** right in every shot: no spinner, empty list, error, or half-loaded page.
- **Nothing private**: no real names, emails, paths, notifications, menu bar, or other apps.
- **Sharpness** on the closest shots: small text still crisp.

## Compare with the reference

Put the new film's numbers next to the reference's, and the two sheets side by side:

```text
                       reference     new film
size / fps / length    1920x1080 30  ...
cuts found / worst     6 / 0.3 f     ...
shot frames past edge  0             ...
closest view           z 3.6 (1.93x) ...
```

Then the user watches both. Correct is measured; good is their call.
