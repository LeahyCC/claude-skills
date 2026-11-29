# Brief

The brief is one page in the film folder, `brief.md`. Everything on screen traces back to it, and everything in it traces back to the product's README or site.

## What to gather, never guess

| Field | Where it comes from | Example (Musimo cut 2) |
| --- | --- | --- |
| Product name and URL | README title, site, package metadata | Musimo, musimo.app |
| Audience | README intro, who the install steps assume | People who own their music and run a home server |
| One message | The README's first paragraph, in seven words or fewer | Your music, at home. |
| Cold open lines | The pitch, split into two short lines | All the music you own / deserves a better home. |
| Feature beats, 5 to 7 | README feature list, in the order a new user meets them | library, visualizer, search, downloads, listeners, layouts, phones |
| Claims | One line per caption, each with its source | "Gapless playback" (README, Features, line 3) |
| Limits to show | Licence notes, platform limits, anything a caption could overstate | "For music you have the right to keep." |
| Not shipped | Roadmap items, flags off by default, branches | Left out, or captioned "coming soon" |
| Brand | Theme file for colours, font files, logo SVGs, by path | `frontend/src/style.css`, `site/logo/` |
| Stand-in data | The repo's fixtures or demo mode | `e2e/showcase-fixtures.ts`, IOSpec `-mock` |
| End card line | README one-liner, plus two or three facts | Free and open source · No account · No analytics |

## Claims

- Quote or paraphrase only what the README or site says today, on the branch being filmed. Name the file and line in the brief.
- Numbers on screen (counts, speeds, prices) need a source line too. If the product computes them, they come from the invented data and read as obviously illustrative.
- A feature on a branch, behind a flag, or in a roadmap is not shipped. Leave it out, or caption it "coming soon" and say so in the brief.
- A promise the footage cannot show (privacy, licences, "no account") goes on the end card as a plain fact from the README, not dressed up as a demo.

## Beats

Each beat is one shot of 2 or 4 seconds (one or two bars at 120 BPM). Pick beats where something visibly changes: a page opens, a list fills, a state flips. A settings page with nothing moving is a still, so it is a weak beat.

```text
beat         what changes on screen               caption (source)
library      the pointer drifts over covers       Your whole collection. (README, intro)
album        Play all is clicked, ring            Big art, every album... (Features 1-3)
visualizer   the stage moves with the music       A visualizer that moves with the song. (Features 5)
```

## Before capture

- Run the product locally on its isolated or test stack, never on the user's live data.
- Open every screen of the walk once and look for anything private: real names, emails, file paths, tokens, notifications, other apps.
- Confirm stable locators (roles and names) for each click.
- Ask the user only what the README cannot answer: the audience if it is unclear, and whether a beat may show a feature that is not shipped.
