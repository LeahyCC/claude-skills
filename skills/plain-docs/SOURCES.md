# Sources

Checked 2026-12-29. The 2026-12-17 record follows, with rows added 2026-12-27 marked and its wrong rows corrected. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Review record, 2026-12-29

Every row was checked against the page or file itself, or by running it.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| `scripts/check-trim.mjs` | REVISE | 58 trims that each change a fact were run through the old script, and 56 came back with no `FAIL` and no `LOOK`: units (`5-minute` to `5-hour`, `10k` to `10M`), numbers in words, versions inside names (`Python3`), a dropped "not", "may" to "will", swapped link targets, `--force-with-lease` cut to `--force`, and code that was indented, quoted or in a fence never closed. The new version catches 55 of the 58, and 30 of them stay as cases in the check. | `node reviews/plain-docs/checks/check-skill.mjs` |
| `scripts/check-trim.mjs`, false alarms | REVISE | 8 of 19 trims that keep the fact used to fail, such as "thirty seconds" to "30 s" and "1 million" to "1,000,000". None does now. | Same check |
| `scripts/check-trim.mjs`, input | REVISE | Windows PowerShell 5.1 writes UTF-16 when it redirects `git show` to a file. The script read that as UTF-8, failed a good trim and missed a cut warning. PowerShell 7 and Git Bash were fine. | Run in all three shells |
| `scripts/check-trim.mjs`, after review | REVISE | A second reader broke that new version, and every case was run again before the fix. A warning cut from an admonition was only listed as `GONE`, which the older script had caught. Numbers in `_underscores_`, footnotes, link titles, `½` and `10²`, and one that starts a wrapped line, all changed in silence. So did `Python3.12` cut to `Python3` and swapped shortcut links. "5 PM" to "5 pm" failed for nothing. All are cases in the check now. | Same check |
| `scripts/check-trim.mjs`, limits | KEEP | It is a net with holes, not proof that a trim is safe. The holes we know of are listed at the top of the script. Four of them are `LIMIT` cases in the check. | Same check |
| examples.md, "no facts added" | REVISE | It said that claim came from the script. The script can only say it found no new number, code or link. | The script itself |
| cut-and-sound.md and README.md, before and after pairs | REVISE | Five Afters held a setting, a file name or a number the Before never had, against this skill's own rule, and the script fails all five. Three more made a softer claim the Before lacked. The facts are now in the Befores. Chat leftovers had no pair, so one was added. The check now runs every pair except Borrowed authority, whose fix is to find a source. | Same check |
| examples.md, what changed | REVISE | It said the last paragraph "repeated line 1 word for word". It did not. Line 1 of the After was made from it. | The page itself |
| SKILL.md, "Only layer 3 changes by type" | REVISE | The by type table in page-shape.md changes every layer by type, and says so. | [page-shape.md](./resources/page-shape.md) |
| page-shape.md, ADR status | ADD | The page had no word on status, so an ADR written from it left it out. Nygard's four are proposed, accepted, deprecated and superseded, and a reversed decision is kept and marked. MADR 4.0.0 has the same four plus rejected. Its Consequences section is optional, so layer 4 rests on Nygard: list every consequence, the bad ones too. | [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions), [MADR 4.0.0 template](https://github.com/adr/madr/blob/4.0.0/template/adr-template.md) |
| README.md, Diataxis line | REVISE | It said all four types are behind the table. The table has no tutorial row. Diataxis keeps tutorials apart from how-to guides. | [Start here](https://diataxis.fr/start-here/) |
| GOV.UK links | REVISE | The clear language and clear structure links here were 404. Both pages sit under `/writing-guidelines/`. The rules quoted from them still hold: 5 sentences, 25 words, most important information first. | [Clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/), [clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/) |
| Humanizer count | REVISE | "12 of 26" was wrong. The sound list table covers 13 patterns in 12 rows (1, 2, 4, 6, 12, 13, 16 to 19, 22, 25, 26), the weak alone lists cover 8 to 11, and the heading rule in page-shape.md covers 20. That is 18 of 26. | [Humanizer SKILL.md](https://github.com/blader/humanizer/blob/v5.0.2/SKILL.md) |
| Humanizer 5.0.2 (2026-12-19) | KEEP | Compared line by line with 5.0.0. Same 26 patterns, new examples, commas and a few reworded guidance lines. Nothing here changes. | [Releases](https://github.com/blader/humanizer/releases) |
| Wikipedia, em dashes and "In summary" | KEEP | Both now sit under "Historical indicators", em dashes as "2022 to September 2026", because newer models use fewer. The skill already lists em dashes as weak alone, so the rule stays. | [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), revision 1393750282 |
| Install commands | KEEP | `npx skills add` was run in an empty folder and put all seven files in place. `--marketplace` is a documented flag of `plugin install`. | [Discover plugins](https://code.claude.com/docs/en/plugins/install) |
| Ponytail ladder, never cut line and modes, Google headings and voice | KEEP | Read again. No change. | Sources below |

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md contents list | ADD | File is over 100 lines. Contents list added under the title, as CONTRIBUTING asks. | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| SKILL.md the shape, mode 1, mode 2, cut ladder, rules | KEEP | These are this skill's own rules, not quoted from a source. Checked against the Diataxis types and the Humanizer and Ponytail text below. | Sources below |
| SKILL.md sound list | KEEP | Each tell checked against Wikipedia (see Sound list row below) or Humanizer 5.0.0. | Sources below |
| SKILL.md review checklist | KEEP | Items still match the resources. | Resources below |
| README.md, Diataxis line | REVISE | Now names all four types (tutorial, how-to, reference, explanation). Diataxis still has four types and the same two axes. | [diataxis.fr](https://diataxis.fr/), [start here](https://diataxis.fr/start-here/) |
| README.md, GOV.UK line | REVISE | URL moved. The old `gov.uk/guidance/content-design/writing-for-gov-uk` returns 301 to a page that forwards to the writing guidelines. "One idea at a time" is not in the guidance. It says paragraphs of no more than five sentences, and splitting sentences over 25 words. | [Writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/), [clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/), [clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/) |
| README.md, Google line | ADD | Sentence case headings come from Google, not GOV.UK. GOV.UK's headings page gives no capitalisation rule. | [Google headings](https://developers.google.com/style/headings) |
| Page shape, heading case | KEEP | Sentence case stays. Now sourced to Google. | [Google headings](https://developers.google.com/style/headings) |
| Sound list, AI words | KEEP | Wikipedia lists delve, robust, crucial, pivotal, tapestry, landscape, boasts. Humanizer lists delve and robust. `leverage`, `seamless`, `comprehensive` and `streamline` are on neither list, so they are this skill's own picks. (Corrected 2026-12-29.) | [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), [Humanizer](https://github.com/blader/humanizer) |
| Sound list, "Let's dive in", "Great question", "And that is the real win", "experts recommend", "studies show" | KEEP (illustrations) | Wikipedia does not list these phrases. The first two are in Humanizer word for word. The rest are this skill's wording of patterns 2 and 17. "A crucial role" is on Wikipedia's list, under undue emphasis on significance. (Corrected 2026-12-29.) | [Humanizer SKILL.md](https://github.com/blader/humanizer), sections 2, 4, 17, 22 |
| Sound list, not X but Y, plain verbs, em dashes, "In summary", "I hope this helps" | KEEP | Each is listed on Wikipedia (negative parallelism, em dashes, "serves as", "features", "boasts", "In summary", "I hope this helps"). One-line closers are Humanizer's pattern 2, not Wikipedia's. (Corrected 2026-12-29.) | [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) |
| Humanizer count | KEEP | Humanizer 5.0.0 still has 26 numbered patterns. How many are used here: see the 2026-12-29 record. | [Humanizer SKILL.md](https://github.com/blader/humanizer) |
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
| [blader/humanizer](https://github.com/blader/humanizer) `SKILL.md`, 26 patterns, v5.0.2 | in full | The sound list. Only the patterns that show up in docs were taken, 18 of 26. The "never invent a fact" rule is this skill's own, not Humanizer's. |
| Wikipedia, [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) (via Humanizer) | sections behind the taken patterns, to reference 31 | Why the tells exist: the model picks the wording that fits the widest range of readers, so docs drift to inflated, vague, staged prose. |
| [GOV.UK writing guidelines](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/), [clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/), [clear structure](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-structure/) | the three pages | Plain English, put the most important information first, split long sentences, no more than five sentences per paragraph. The old content-design URL redirects here. |
| [Diataxis](https://diataxis.fr/) | home and start-here pages | The by type split. Tutorial, how-to, reference, and explanation want different substance, which is why the layers hold different things by type. |
| [Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | in full | ADR status, keeping a replaced ADR, and layer 4: every consequence, not only the good ones. |
| [Google developer documentation style guide](https://developers.google.com/style) | headings and voice pages | Sentence case for headings. Active voice preferred, with exceptions. |

## Not taken

- Humanizer patterns for personal and marketing prose (curly quotes, sales rhythm, voice matching). Docs stay neutral. A project voice sample still wins where these rules disagree.
- Humanizer 5.0.0 patterns on knowledge-limit disclaimers (§23) and sample matching. Chat and voice matters, out of scope here.
- Ponytail modes (lite, full, ultra) and its review and audit commands. Docs get two modes only: write and trim.
- Diataxis tutorials. The table has no row for them: a lesson for a learner is a different job from a how-to.
- Diataxis as a filing system for a whole docs site. This skill shapes one page. Site layout is a bigger job.
- GOV.UK tone of voice (the `right-tone` page). Not read, not needed for the rules here.

## Not claimed

- No benchmark. The one worked example (257 words to 34, facts kept) is in [examples.md](./resources/examples.md). It shows the shape on one doc. It is not a measured study across many docs.
