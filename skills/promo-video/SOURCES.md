# Sources

Checked 2026-12-17. The skill was written 2026-11-28 and 29.

## Taken from skill-video-studio

[aaitor/skill-video-studio](https://github.com/aaitor/skill-video-studio), MIT, Copyright (c) 2026 Aitor Argomaniz. Read at v1.0.2 (commit `e7f8c07`), `.claude/skills/devrel-video/`.

| File there | Read | Taken into | What |
| --- | --- | --- | --- |
| `SKILL.md` | in full | SKILL.md, render-qa.md | The thin-orchestrator idea (drive HyperFrames and ffmpeg, do not reimplement them), "gather, never guess" for inputs, claims only from the product, skipping `hyperframes init` for a folder that already holds the capture |
| `references/production-notes.md` | in full | edit.md, render-qa.md, capture-web.md | The composition contract (sibling `class="clip"` elements, a paused timeline on `window.__timelines["main"]`, a stable `id` on every animated element), the telemetry and skills-download variables, vendoring GSAP and fonts for confidential work, dense keyframes (`-g 30 -keyint_min 30 -sc_threshold 0`) so the renderer does not freeze footage |
| `templates/composition.html` | in full | templates/composition.html | The HyperFrames skeleton: root `data-composition-id`, clips on tracks, `<audio class="clip">` for the music |
| `templates/thumbnail.html` | in full | templates/thumbnail.html | The 1280x720 layout: brand, headline, sub-line on the left, a tilted hero shot with a play button on the right |
| `scripts/render-qa.sh` | in full | render-qa.md, `scripts/qa.mjs` | Lint, check, render, ffprobe, contact sheet, read the sheet before done |

## From the Musimo launch film (cut 2)

Made on 2026-11-28 and 29 with skill-video-studio, in `skill-video-studio/projects/musimo-launch/`. Read in full: `index.html`, `take3/beats.json`, `renders/producthunt/listing.md`, `thumbnail.html`, and Musimo's `frontend/e2e/promo-capture.spec.ts` with its paragraph in `docs/testing.md`.

| Part | Taken into |
| --- | --- |
| `view()`, `onScreen()`, `cut()` with punch and flash, `move()`, `words()`, `leave()`, `ring()` | templates/composition.html, `scripts/camera.mjs` |
| Cold open (blurred backdrop, clipped hero, one word per intro beat), logo before the drop, phones scene, end card | templates/composition.html, edit.md |
| The recorder: CDP `Page.startScreencast` at full pixel size with `html` zoom (the screencast ignores `deviceScaleFactor`), the wall-clock footage time with `cut()` and `roll()`, beat marks, a stand-in `EventSource`, phone screenshots at 3x | templates/capture.spec.ts, capture-web.md |
| Product Hunt upload lessons | deliverables.md |

Changed on purpose:

- `cut()` now lands its punch about the frame's centre instead of the shot's top-left corner, so the blur never reaches a frame edge.
- Capture defaults to 3x (4320 x 2430). Cut 2's closest views were z 3.0 to 3.6 on 2x footage, 1.5 to 1.9 times past the recorded pixels.
- Cut times come from `BAR[i]`, built from the measured grid, not from typed numbers.
- The recorder applies the zoom once `<html>` exists. The same one-line init script, copied into a fresh checkout, ran before the root element and silently recorded a 4320 px wide layout.
- The recorder draws a pointer, because the screencast leaves out the mouse.

## Measured for this skill

| What | How | Result |
| --- | --- | --- |
| `beats.mjs` against librosa on ElevenLabs take C (`bgm-c.mp3`) | librosa's beat list from the Musimo session (72 beats), `beats.mjs compare` | 119.77 BPM. Drop 8.034 s. 66 of 72 beats within 0.05 s, mean gap 0.005 s. The 6 others sit in two bridges (5.9 to 7.5 s, 36.0 to 36.6 s) where librosa bends its tempo to join two phases and beats.mjs keeps the tempo |
| The same against HyperFrames 0.9.106 `hyperframes beats` | `beats.mjs compare` | HyperFrames is the odd one out: about 0.1 s off in the intro and 0.23 s off from 23.5 s on. Librosa and beats.mjs agree there |
| Chrome screencast at 3x | Playwright 1.63 with Chromium, 4320 x 2430 viewport, `zoom: 3`, a page repainting every frame | Full-size 4320 x 2430 frames at about 28 fps (2880 x 1620: about 29 fps) |
| HyperFrames render of 3x footage | A 5 s composition from 4320 x 2430 H.264 footage, `--quality high` | Rendered 1920x1080 in 7 s (6 s from 2x), no frozen frames by ffmpeg `freezedetect` |
| Mac window capture on IOSpec | `window-capture.swift` on IOSpec's floating panel, `-mock -temperatureUnit fahrenheit`, 10 s | 734x968 from a 367x484 pt panel (2x). `screencapture -l` of the same app's detail window saved 1000x732, 1x. A dev build launched with `-openDetail` opened no window; the installed release copy with the same arguments did |
| `qa.mjs edges` | Magenta-page renders with every layer but the footage hidden | Cut 2: 0 of 1,094 shot frames past the edge. The fresh film: 0. A copy of the fresh film with one cut framed at z 1.1: 15 frames flagged, page along the right and bottom. The first version hid only the background, and the vignette hid that same gap |
| Fresh end-to-end run | A subagent given only this skill, a scratch checkout of musimo main with the old recorder deleted, and take C | 1920x1080, 30 fps, 41.5 s. 8 cuts found, worst 0.3 frames off a bar. Closest view z 2.8 on 3x footage (0.93x the recorded pixels). Capture 4320x2430 at 24.8 fps. It found 14 problems in the first version of the skill, all fixed or written down (see the review tasks) |
| Pointer under page zoom | Chrome via Playwright 1.63, page at `zoom: 3`, mouse moved to a button's centre | `mousemove` reports window pixels (1650), so an arrow inside the zoomed page lands at 4950 unless the position is divided by the zoom |

## Review record, 2026-12-17

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| deliverables.md, thumbnail.html: YouTube thumbnail | REVISE | Spec now recommends 3840x2160, min 640 wide, JPG or PNG, 50 MB. "GIF" and "under 2 MB" removed. 1280x720 kept as the template size, since it is above the minimum. | [YouTube Help: thumbnails](https://support.google.com/youtube/answer/72431) |
| capture-web.md: why not Playwright's video | REVISE | "Scaled to 800 px wide" was too flat. `recordVideo` defaults to the viewport fitted into 800x800, and both it and `page.screencast.start()` (1.59, MP4 in 1.66) take `size` and `fps`. The CDP recorder stays for its footage clock and beat marks. Not retried at 4320 px. | [Screencast API](https://playwright.dev/docs/api/class-screencast), [Playwright release notes](https://playwright.dev/docs/release-notes) |
| capture.spec.ts, CDP screencast, zoom, `deviceScaleFactor` claims | KEEP | Playwright 1.64 to 1.66 notes list nothing that changes `page.mouse`, `page.screenshot` or CDP sessions. The 1.63 measurements are not re-run on 1.66. | [Playwright release notes](https://playwright.dev/docs/release-notes), [CDP Page.startScreencast](https://chromedevtools.github.io/devtools-protocol/tot/Page/#method-startScreencast) |
| window-capture.swift, capture-mac.md | KEEP | `SCRecordingOutput` is still macOS 15.0 and later, `SCContentFilter` 12.3 and later. | [SCRecordingOutput](https://developer.apple.com/documentation/screencapturekit/screcordingoutput), [SCContentFilter](https://developer.apple.com/documentation/screencapturekit/sccontentfilter) |
| ffmpeg commands (libx264, crf, `-g`, `-sc_threshold`, scdet, freezedetect, crop, scale) | KEEP | Flags unchanged. Latest FFmpeg is 9.1 ("Gauss"); the commands were run on 9.1 in the checks below. | [FFmpeg download](https://ffmpeg.org/download.html#releases), [ffmpeg-filters](https://ffmpeg.org/ffmpeg-filters.html) |
| HyperFrames pin 0.9.106 | KEEP | Latest is 0.10.46 (2026-12-15). The pinned version still installs and runs. 0.10.46 still has `render --quality`, `snapshot --at --no-end` and `measure cuts`, but no film was rendered on it, so the pin stays until one is. | npm registry, `hyperframes@0.10.46 --help` |
| Product Hunt sizes | KEEP | Product Hunt's help centre is rendered by script and states no image sizes, so they stay in "Not claimed". | [Product Hunt help](https://help.producthunt.com) |
| YouTube chapters, upload encoding | KEEP | Chapters: 0:00 first, three or more, 10 s minimum, unchanged. | [Video chapters](https://support.google.com/youtube/answer/9884579), [Upload encoding](https://support.google.com/youtube/answer/1722171) |

Checks run 2026-12-17: frontmatter check and strict plugin validate pass. `reviews/promo-video/checks/check-scripts.mjs` was not run to the end on Windows: it needs a symlink, which is refused without elevation, and its dynamic import of a Windows path fails first. Run it on the Mac.

## Specs and docs

| Source | Read | Used for |
| --- | --- | --- |
| [librosa beat_track and onset_strength](https://librosa.org/doc/main/generated/librosa.beat.beat_track.html) | method and defaults | `beats.mjs`: 22050 Hz, 2048 FFT, 512 hop, 128 Slaney mel bands, 80 dB floor, mean positive flux, the `n_fft / (2 * hop)` centring delay, 120 BPM log-normal tempo prior, tightness 100, trim at half the RMS |
| Ellis, D. "Beat Tracking by Dynamic Programming", Journal of New Music Research 36(1), 2007 | algorithm | The dynamic programme in `beats.mjs` |
| [Chrome DevTools Protocol, Page.startScreencast](https://chromedevtools.github.io/devtools-protocol/tot/Page/#method-startScreencast) | method, `maxWidth`, `maxHeight`, frame ack | The recorder; frames come at the page's CSS size |
| HyperFrames 0.9.106 CLI help (`render`, `snapshot`, `measure`, `beats`, `lint`, `check`) | `npx hyperframes <command> --help` | Commands and flags in render-qa.md and deliverables.md |
| `man screencapture` (macOS 27) | `-v`, `-V`, `-R`, `-l`, `-o`, `-x`, `-C`, `-k` | capture-mac.md, the fallback recorder |
| [Apple ScreenCaptureKit](https://developer.apple.com/documentation/screencapturekit): `SCContentFilter(desktopIndependentWindow:)`, `SCStreamConfiguration`, `SCRecordingOutput` (macOS 15) | API reference | templates/window-capture.swift |
| [YouTube Help: Add video thumbnails](https://support.google.com/youtube/answer/72431) | image size and limits | Recommended 3840x2160, at least 640 wide, JPG or PNG, 50 MB. The older 1280x720, GIF and 2 MB limits are gone |
| [YouTube Help: Video chapters](https://support.google.com/youtube/answer/9884579) | requirements | First timestamp 0:00, at least three ascending, each at least 10 s |
| [ffmpeg filters: scdet, freezedetect](https://ffmpeg.org/ffmpeg-filters.html) | the two filters | `qa.mjs cuts`, the 3x render check |

## Not taken

- `capture.sh`: records through Playwright's video, which scales frames to 800 px wide. Too soft for close-ups.
- `thumbnail.sh`: drives `playwright-cli`, and fails silently when that has no browser installed. The thumbnail here renders with `hyperframes snapshot`, which errors when something is missing.
- `gen-bgm.py`: synth music generated by code. It sounds cheap, so this skill uses only ElevenLabs or a supplied track.
- Narration, avatar, subtitles burned in, terminal capture (`tts.sh`, `avatar.sh`, `narrate.py`, `retime.py`, `capture-terminal.sh`): a launch film here has no voice, so they are out of scope.
- The browser-frame chrome (fake address bar around the footage): the camera frames the product itself.

## Not claimed

- Product Hunt sizes come from third-party guides and cut 2's own upload, not a Product Hunt spec page: 1270 x 760 gallery images and a 240 x 240 icon. Guides disagree on the square size (240 x 240 or a 240 x 180 crop of the first image). Check the form on the day.
- ElevenLabs credits (about 900 a take) and the need for 4 takes come from the Musimo session, not ElevenLabs' price list. Commercial use depends on the user's plan.
- The 24 fps floor for a 3x walk is a judgement, not a measurement: a page that repaints rarely sends fewer frames without looking worse.
- `qa.mjs cuts` misses cuts hidden by a flash and blur (cut 2's 24.03, 30.03, 34.03). The composition's `BAR[i]` times are the record for those.
