# Render and check

## Render

```bash
cd $P
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_SKIP_SKILLS=1
npx hyperframes lint && npx hyperframes check
npx hyperframes render --quality high -o renders/film.mp4
```

- Skip `hyperframes init`: it refuses a folder that already holds files, and the render only needs `index.html`.
- The three environment variables turn off telemetry and the skills download on every call.
- For anything confidential, vendor GSAP and the font into the folder, so no remote `<script>`, font or media remains.
- A preview while editing: `npx hyperframes snapshot . --at 8.2,12.5,30.2` saves those moments as PNGs in seconds.

## Measure

| Check | Command | Pass |
| --- | --- | --- |
| Size, rate, length, sound | `node scripts/qa.mjs probe renders/film.mp4` | 1920x1080, 30 fps, 35 to 45 s, audio present |
| Cuts on the bars | `node scripts/qa.mjs cuts renders/film.mp4 --grid grid.json` | No detected cut more than 1 frame from a bar line |
| Cuts, second opinion | `npx hyperframes measure cuts renders/film.mp4` | The same cut list, give or take a flash |
| Footage edge | `node scripts/qa.mjs edges .` | 0 shot frames past the footage edge |
| Zoom and clamp | `node scripts/camera.mjs check index.html` | 0 too close, 0 too wide |
| Contact sheet | `node scripts/qa.mjs sheet renders/film.mp4 --every 1.5 --out renders/sheet.png` | Read it (below) |

How each check works, and what it misses:

- `qa.mjs cuts` runs ffmpeg's `scdet` (threshold 8) and pairs each detected cut with the nearest bar. A cut that lands under a flash and blur can score below the threshold and go unseen: cut 2's 24.03, 30.03 and 34.03 cuts are not detected. Those cuts take their times from `BAR[i]`, so check them in the composition, and use `hyperframes measure cuts`, which lists flashes separately.
- `qa.mjs edges` renders a copy of the film on a magenta page with the background layer hidden, then tests every shot frame's four outermost lines. Half a side of magenta is a shot that does not reach that side. A frame that is almost all magenta is a shot fading in from nothing (cut 2's first 3 frames) or footage that failed to load: look at those by eye.
- `camera.mjs check` reads the `view(...)` calls, so it covers what the composition asks for, including the punch. It cannot see a transform set some other way.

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
