# Sources

Checked 2026-12-17. Rows added 2026-12-27 are marked. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md contents list | ADD | File is over 100 lines. Contents list added under the title, as CONTRIBUTING asks. | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| SKILL.md the shape, mode 1, mode 2, cut ladder, rules | KEEP | These are this skill's own rules, not quoted from a source. Checked against the Diataxis types and the Humanizer and Ponytail text below. | Sources below |
| SKILL.md sound list | KEEP | Each tell checked against Wikipedia (see Sound list row below) or Humanizer 5.0.0. | Sources below |
| SKILL.md review checklist | KEEP | Items still match the resources. | Resources below |
| README.md, Diataxis line | REVISE | Now names all four types (tutorial, how-to, reference, explanation). Diataxis still has four types and the same two axes. | [diataxis.fr](https://diataxis.fr/), [start here](https://diataxis.fr/start-here/) |
| README.md, GOV.UK line | REVISE | URL moved. The old `gov.uk/guidance/content-design/writing-for-gov-uk` returns 301 to the writing guidelines. "One idea at a time" is not in the guidance. It says paragraphs of no more than five sentences, and splitting sentences over 25 words. | [Writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/), [clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/clear-language/), [clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/clear-structure/) |
| README.md, Google line | ADD | Sentence case headings come from Google, not GOV.UK. GOV.UK's headings page gives no capitalisation rule. | [Google headings](https://developers.google.com/style/headings) |
| Page shape, heading case | KEEP | Sentence case stays. Now sourced to Google. | [Google headings](https://developers.google.com/style/headings) |
| Sound list, AI words | KEEP | Wikipedia still lists delve, leverage, robust, crucial, pivotal, tapestry, landscape, boasts. `seamless`, `comprehensive` and `streamline` now appear only in quoted examples or other sections. Kept as Humanizer's list. | [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), [Humanizer](https://github.com/blader/humanizer) |
| Sound list, "plays a crucial role", "Let's dive in", "Great question", "And that is", "experts widely", "studies show" | KEEP (illustrations) | Wikipedia does not list these phrases. They come from Humanizer's patterns, which the skill takes as examples. Not claimed as Wikipedia's wording. | [Humanizer SKILL.md](https://github.com/blader/humanizer), section 4, 22 |
| Sound list, not X but Y, one-line closers, plain verbs, em dashes, "In summary", "I hope this helps" | KEEP | Each is listed on Wikipedia (negative parallelism, em dashes, "serves as", "features", "boasts", "In summary", "I hope this helps"). | [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) |
| Humanizer count, "12 of 26" | KEEP | Humanizer 5.0.0 still has 26 numbered patterns. The sound list table takes 12 of them. | [Humanizer SKILL.md](https://github.com/blader/humanizer) |
| Humanizer rule "never invent a fact" | REVISE | Humanizer 5.0.0 now says it may add a fact the writer knows when the draft lacks one. This skill's stricter rule ("Never invent a fact to fill a gap") is its own choice and stays. | [Humanizer SKILL.md](https://github.com/blader/humanizer) |
| Ponytail never cut line | REVISE | Ponytail's never cut line now reads: validation at trust boundaries, error handling that prevents data loss, security, accessibility, hardware calibration, anything the user asked for. The skill's docs line is its own adaptation. | [Ponytail SKILL.md](https://github.com/dietrichgebert/ponytail) |
| SKILL.md mode 2, `scripts/check-trim.mjs` (2026-12-27) | ADD | Trim mode promised that facts stay the same and nothing checked it. The idea of comparing numbers, code and links after a rewrite comes from unslop-text. The script here is our own and much smaller. | [100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill/tree/34b7ad3/vendor/unslop-text), MIT, commit 34b7ad3 |
| examples.md, before and after (2026-12-27) | REVISE | The After had an install command, a code sample and a limit that the Before never mentioned, while the page said "No facts added". `check-trim.mjs` caught the code. The Before now holds all three, and the counts come from the script. | `node reviews/plain-docs/checks/check-skill.mjs` |
| Ponytail modes (lite, full, ultra) | KEEP | Still three levels. Still not taken. | [Ponytail SKILL.md](https://github.com/dietrichgebert/ponytail) |
| Repo links | KEEP | Both repos exist and are not archived. Ponytail pushed 2026-12-14, Humanizer 2026-12-13. | `gh api` on each repo, 2026-12-17 |
| Trim-past lengths, the 1 entry per screen rule, the picture first aid | KEEP | Opinions of this skill, with no source claimed. Left as they are. | None |

## Taken and adapted

| Source | Read | Used for |
| --- | --- | --- |
| [DietrichGebert/ponytail](https://github.com/dietrichgebert/ponytail) `skills/ponytail/SKILL.md` and README | in full | The ladder shape: stop at the first rung that holds. Adapted from code to docs (does it need to exist, said elsewhere, picture, example, one line, then write). Its never cut line became: steps the reader must follow, warnings that stop lost work, the one working example. |
| [blader/humanizer](https://github.com/blader/humanizer) `SKILL.md`, 26 patterns, v5.0.0 | pattern table in full | The sound list. Only the patterns that show up in docs were taken, 12 of 26. The "never invent a fact" rule is this skill's own, not Humanizer's. |
| Wikipedia, [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) (via Humanizer) | sections behind the taken patterns, to reference 31 | Why the tells exist: the model picks the wording that fits the widest range of readers, so docs drift to inflated, vague, staged prose. |
| [GOV.UK writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/), [clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/clear-language/), [clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/clear-structure/) | the three pages | Plain English, put the most important information first, split long sentences, no more than five sentences per paragraph. The old content-design URL redirects here. |
| [Diataxis](https://diataxis.fr/) | home and start-here pages | The by type split. Tutorial, how-to, reference, and explanation want different substance, which is why only layer 3 changes by type. |
| [Google developer documentation style guide](https://developers.google.com/style) | headings and voice pages | Sentence case for headings. Active voice preferred, with exceptions. |

## Not taken

- Humanizer patterns for personal and marketing prose (curly quotes, sales rhythm, voice matching). Docs stay neutral. A project voice sample still wins where these rules disagree.
- Humanizer 5.0.0 patterns on knowledge-limit disclaimers (§23) and sample matching. Chat and voice matters, out of scope here.
- Ponytail modes (lite, full, ultra) and its review and audit commands. Docs get two modes only: write and trim.
- Diataxis as a filing system for a whole docs site. This skill shapes one page. Site layout is a bigger job.
- GOV.UK tone of voice (the `right-tone` page). Not read, not needed for the rules here.

## Not claimed

- No benchmark. The one worked example (257 words to 34, facts kept) is in [examples.md](./resources/examples.md). It shows the shape on one doc. It is not a measured study across many docs.
