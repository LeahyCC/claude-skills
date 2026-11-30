# Promo Video

A 35 to 45 second launch film of your real product, for a product page, Product Hunt and YouTube. It works for web apps and native Mac apps.

Models making product videos tend to record soft footage, lay music under it without listening, invent claims, and leave everything after the render to you. This skill records sharp footage of the real app with invented data, measures the music's beats, cuts every scene on a bar line, checks the camera never shows past the footage or blows up a close-up, then makes the thumbnail, Product Hunt and YouTube assets.

## Install

```bash
npx skills add LeahyCC/claude-skills@promo-video
```

Or inside Claude Code:

```text
/plugin install promo-video --marketplace LeahyCC/claude-skills
```

**Needs three tools installed**, the one exception to this repo's "zero installed dependencies": ffmpeg and ffprobe, Node 22 or later, and HyperFrames through `npx hyperframes@0.9.106` (pinned: the version this skill was checked against). Web capture also uses the product's own Playwright, and Mac capture the Swift that comes with Xcode.

## What it does

```text
README ──► brief ──► footage at 3x ──► music + beat grid ──► composition ──► 1080p film ──► thumbnail,
            claims     invented data     bars, drop            cut on bars      measured       Product Hunt,
            sourced    (Mac: stand-in    (beats.mjs)           (camera.mjs)     (qa.mjs)       YouTube copy
                        mode, region)
```

**Before:** footage at 800 px wide, zoomed 1.8 times past its pixels for a close-up, cuts placed by "a bar every 2 seconds".

**After:** footage at 4320 px, every view checked against the recorded pixels, every cut within a frame of a measured bar line, and a magenta-page render that proves no shot shows past its edge.

## Coverage

| File | Covers |
| --- | --- |
| [SKILL.md](./SKILL.md) | Which path, the steps, the rules, what done means |
| [resources/brief.md](./resources/brief.md) | Audience, one message, beats, claims with sources, unshipped features |
| [resources/capture-web.md](./resources/capture-web.md) | Chrome screencast at 2x or 3x, the recorder template, beats, stand-in data, phone stills |
| [resources/capture-mac.md](./resources/capture-mac.md) | Privacy gate, mock or real data, one-window capture, Do Not Disturb, moving a native app on cue |
| [resources/music.md](./resources/music.md) | ElevenLabs or a supplied track, the track brief, measuring and picking a take |
| [resources/edit.md](./resources/edit.md) | The composition, the film's shape, camera, cuts, captions, cold open, logo, end card |
| [resources/render-qa.md](./resources/render-qa.md) | Render, the six checks, reading the contact sheet, comparing with a reference |
| [resources/deliverables.md](./resources/deliverables.md) | Web copy, poster, thumbnail, Product Hunt images and upload lessons, YouTube copy and chapters |

| Template | Use |
| --- | --- |
| [templates/capture.spec.ts](./templates/capture.spec.ts) | Playwright recorder: CDP screencast at 2x or 3x, footage clock, beat marks, stand-in live feed, phone stills |
| [templates/composition.html](./templates/composition.html) | HyperFrames film: camera, cut on the bar, word captions, click rings, cold open, logo, devices, end card |
| [templates/thumbnail.html](./templates/thumbnail.html) | 1280x720 YouTube thumbnail, rendered with `hyperframes snapshot` |
| [templates/window-capture.swift](./templates/window-capture.swift) | Mac: records one window at 2x with ScreenCaptureKit, so nothing else can reach the take. Needs Xcode's Swift |

| Script | Does |
| --- | --- |
| [scripts/beats.mjs](./scripts/beats.mjs) | Tempo, beats, drop and bar lines from any audio file; compares two beat lists |
| [scripts/camera.mjs](./scripts/camera.mjs) | `view`, `onScreen`, the punch; checks every view in a composition for zoom and cover |
| [scripts/qa.mjs](./scripts/qa.mjs) | `probe`, `cuts` against the grid, `edges` on a magenta-page render, a labelled contact `sheet` |

## Credit

Parts of this skill come from [skill-video-studio](https://github.com/aaitor/skill-video-studio) by Aitor Argomaniz (MIT, v1.0.2): the HyperFrames composition contract and production notes, the render-and-check flow of `render-qa.sh`, and the thumbnail layout. The camera, cut, captions and scene structure come from the Musimo launch film, which was made with skill-video-studio. What was taken, and what was left out, is listed in [SOURCES.md](./SOURCES.md).

## License

MIT
