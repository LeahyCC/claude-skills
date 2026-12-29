# Plain Docs

Documentation cut to what the reader needs. Every doc in the same 5 layers: why, picture, substance, edges, detail on demand. Works two ways: write a new doc in that shape, or trim an existing one and get a report of what was cut.

## Install

```bash
npx skills add LeahyCC/claude-skills@plain-docs
```

Or inside Claude Code:

```text
/plugin install plain-docs --marketplace LeahyCC/claude-skills
```

## What it does

**Before:**

> Authentication, which checks who a user is, plays a crucial role in modern web applications, serving as a cornerstone of security. In this section we will dive deep into how our seamless auth layer leverages tokens to streamline access. Simply set `AUTH_TOKEN` in `.env`, which the app reads on start.

**After:**

> Authentication checks who a user is. Set `AUTH_TOKEN` in `.env`. The app reads it on start.

It combines three things:

- A cut ladder (from [Ponytail](https://github.com/dietrichgebert/ponytail)): does the section need to exist, is it said elsewhere, can a picture or an example say it, can it be one line.
- A sound list (from [Humanizer](https://github.com/blader/humanizer)): the AI tells that show up in docs, each with a before and after.
- A fixed page shape, so readers always know where a thing lives on the page.

Never cut: steps the reader must follow, warnings that stop lost work, the one working example. Never added: facts the source did not have.

## Coverage

| Resource | Topics |
| --- | --- |
| [page-shape.md](./resources/page-shape.md) | The 5 layers, what each layer holds for README, guide, API reference, concept page, and ADR, length limits, a skeleton to copy |
| [cut-and-sound.md](./resources/cut-and-sound.md) | Cut ladder worked end to end, sound list before and after pairs |
| [examples.md](./resources/examples.md) | One bloated doc cut from 257 words to 34, with the trim report |

| Script | Does |
| --- | --- |
| [check-trim.mjs](./scripts/check-trim.mjs) | Compares a doc before and after a trim. Fails on a number, code or outside link the original did not have, or a link that now goes somewhere else, and lists what was cut. A net with holes, not proof that a trim is safe. Node built-ins only. |

## Verified against

- [Ponytail](https://github.com/dietrichgebert/ponytail): the lazy ladder, cut the solution not the safety
- [Humanizer](https://github.com/blader/humanizer), built on Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)
- [GOV.UK writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/): plain English, the most important information first, long sentences split
- [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) by Michael Nygard: ADR status, consequences, and keeping a replaced ADR
- [Diataxis](https://diataxis.fr/): three of its four types (how-to, reference, explanation) are behind the by type table. Tutorials have no row
- [Google developer documentation style guide](https://developers.google.com/style/headings): sentence case headings

Detail and what was not taken from each: [SOURCES.md](./SOURCES.md)

Last verified: December 2026

## License

[MIT](../../LICENSE)
