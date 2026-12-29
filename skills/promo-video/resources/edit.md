# Edit

## Contents

- [The composition](#the-composition)
- [The film's shape](#the-films-shape)
- [The camera](#the-camera)
- [Cuts](#cuts)
- [Captions](#captions)
- [Cold open and logo](#cold-open-and-logo)
- [Devices and end card](#devices-and-end-card)
- [FAIL and PASS](#fail-and-pass)

## The composition

`templates/composition.html` is a HyperFrames composition: one root `index.html` in the film folder, next to `capture.mp4`, `bgm.mp3`, the font and the phone stills. The rules HyperFrames holds it to:

- Every timed element is a sibling with `class="clip"`, `data-start`, `data-duration` and `data-track-index`. Clips can overlap in time.
- Video is a `<video class="clip">`. `data-playback-start` is the second of the source it starts from; `data-playback-rate` slows it (0.45 for the cold open).
- One paused GSAP timeline on `window.__timelines["main"]`. Every animated element has a stable `id`.
- `npx --yes hyperframes@0.9.106 lint` must pass with 0 errors before a render. `npx --yes hyperframes@0.9.106 check` reports the word reveals as covered text, which is false; render-qa.md says what to do with the rest.

## The film's shape

At about 120 BPM a bar is 2 seconds. The shape that worked for cut 2, with `BAR[0]` at the drop (the template uses these indexes):

```text
BAR      intro │ 0  1 │ 2  3 │ 4  5 │ 6  7 │ 8  9 │ 10 │11  12 │ 13 ──────
seconds  0-8   │ 8 10 │12    │16    │20    │24    │ 28 │30     │ 34 to the end
         cold  │s1 s2 │  s3  │  s4  │  s5  │  s6  │ s7 │devices│ end card
         open  │drop                                  wide
```

- 5 to 7 product shots of one or two bars. One idea per shot.
- Put the strongest moving moment straight after the drop or as the cold open's hero.
- End card from a bar line to the end of the music, with the URL readable for at least 3 seconds.

## The camera

Every product shot is the same `capture.mp4` from a different `data-playback-start`, moved by `view(cx, cy, z, fy)`:

- `(cx, cy)` is a point in layout pixels (the 1440 x 810 desktop), the thing that changes in this shot.
- `z` is output pixels per layout pixel. 1.333 shows the whole 1440 window. `LAYOUT.scale` (3 on 3x footage) is one recorded pixel per output pixel.
- `fy` is where that point sits on screen vertically: 430 keeps it above the caption, 540 centres it.
- The clamp moves the point if the requested framing would show past the recording. A move between two clamped views stays covered.

Zoom by purpose, on 3x footage (divide by 1.5 on 2x):

| Shot | z | Shows |
| --- | --- | --- |
| Whole window | 1.333 to 1.5 | Layout, a second layout, the end of a walk |
| A region (a list, a panel) | 2.0 to 2.4 | Where a feature lives |
| A control or a few rows | 2.6 to 2.8 | A click, a state change, small text |
| Over the cap | more than 3 (2 on 2x) | Never: the picture is upscaled and soft |

Cut targets stay at z 2.8 or less on 3x, because `cut()` lands from 7% closer. Run `node scripts/camera.mjs check index.html` after every camera change. It lists every view with its scale against the recorded pixels and fails on any that is too close, or too wide to cover the frame. Mark a blurred backdrop with `// backdrop` at the end of its line.

## Cuts

- Every scene's `data-start` is a value from `grid.json`'s `cutTimes` (8.033, not 8.034 or 8.03). HyperFrames reads the attribute as written, so type the number. The timeline uses `BAR[i]`, built from the same grid.
- Every scene's `data-duration` is the next scene's `data-start` minus its own, the cold open and its logo included. Snapped bars are not all 2 s apart (20.0 to 24.033 is 4.033), so a typed 4.0 leaves one bare frame before the next shot, and a logo, caption or devices clip that runs long stays on top of the next scene.
- A shot must not hold a scene change of its own (a visualizer changing preset, a page navigating). It reads as a cut off the bar. Start the shot after the change or end it before.
- `cut()` lands the shot from 7% closer, blurred 14 px and bright, over 0.38 s, with a soft accent flash. The punch is about the frame's centre, so every edge starts off-screen and the blur never shows the page.
- Inside a shot, `move()` pushes in or pans: slow (1.5 to 3.5 s, `power1.inOut`) for a long hold, fast (0.6 to 0.75 s, `power3.inOut`) to arrive on a control before a click.
- `ring()` marks a click where it lands, at the `beats.json` click time mapped into film time: `t_film = shot.data-start + (t_footage - shot.data-playback-start)`.

## Captions

- One claim per shot, from the brief's source lines. A headline of 2 to 7 words, an optional sub-line, and an optional small third line for a limit ("For music you have the right to keep.").
- At most two highlighted words (`.hl`), the ones that carry the claim.
- `words()` lifts each word in on a stagger, 0.07 to 0.17 s after the cut; `leave()` lifts the caption out 0.25 s before the next cut.
- Readable means: 84 px headline, 32 px sub-line, on the scrim, held at least 1.5 s after it lands. Check on the contact sheet.

## Cold open and logo

- The one thing in the product that moves best (a visualizer, a live chart, a filling queue), slowed to 0.45: blurred huge as the backdrop, and cropped sharp as the hero with `clip-path: inset(...)`. Keep the hero a framed card about a third of the frame wide, with backdrop on every side: a crop that runs to the frame's edge leaves a hard seam.
- Two lines from the README's pitch. Line one lands one word per intro beat (`INTRO_BEATS` from the grid).
- The logo builds over the last bar before the drop: the mark pops in, the wordmark's parts follow, and the lockup grows into the drop. The drop is the cut to the first product shot.
- The logo is the product's real SVG, copied from its repo or site. Never redrawn, never a guess at the font. Strip the SVG's own `<style>` and media queries (a light-mode rule can turn it dark on the film's background) and set `fill` and `stroke` on the elements.
- Captions use the brand's font, the one the logo and site use. The footage shows the app's own font; the two may differ (Musimo: Geist for the brand, Inter in the app), and that is fine.

## Devices and end card

- Devices (optional): four phone stills rise in on a 0.25 s stagger, then float. Only if the product has a phone layout.
- End card: the logo again, then the one message, the URL and two or three plain facts from the README, one beat apart (`GRID.beatSeconds`). Fade to black over the last 0.9 s.
- A credit line for a tool is optional. Ask the user; the default is none.

## FAIL and PASS

```js
// FAIL: z 3.6 on 2x footage is 1.8 output pixels per recorded pixel (cut 2's search shot). Soft.
cut("#s4", view(60, 30, 3.6), 24.03);

// PASS: record at 3x, or frame wider. z 2.7 on 3x footage is 0.9, sharp even through the punch.
cut("#s4", view(60, 30, 2.7), BAR[8]);
```

```js
// FAIL: a cut time typed by hand from "a bar every 2 s". Bars count from the drop (8.03), not from 0,
// so this lands a frame early. Another track's bars may not be 2 s at all.
cut("#s5", view(720, 190, 2.35), 26.0);

// PASS: from the measured grid, snapped to a frame.
cut("#s5", view(720, 190, 2.35), BAR[9]);
```
