# Sources

Checked 2026-12-29. Rows added on other dates are marked. Review records below.

## Anthropic

| Source | Read | Used for |
| --- | --- | --- |
| [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) | in full | Be explicit; give the reason; explicit action vs suggestion; XML tags; long inputs at the top; quote first; prefer general instructions over prescriptive steps; avoid test focus and hardcoding; read files before answering; overeagerness. Self-check: Opus 5 verifies without being told, and carried-over verification instructions cause over-verification. |
| Model pages: [Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6) and [Sonnet 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6) (both in full, 2026-12-29), [Opus 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5), Opus 5.5, Fable 5, [Fable 5.1](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1), Sonnet 5.5 and Haiku 5.5 (sections) | mostly in full | Say a disagreement in a sentence and continue as asked. Follow-up bugs are reported, not fixed. Tests only where the repo keeps them. Report every finding, filter in a second pass. Tag each pasted block. Complete spec up front. Haiku 5.5 at `low` and `medium` effort sometimes reports a change as done without running a check, so a named proof matters there. |
| [Develop tests / success criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests) (the old define-success URL redirects here) | criteria and grading sections | Specific, measurable proof instead of "good performance". |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | in full | Give a check Claude can run; `/goal`, Stop hook, verification subagent; show evidence rather than asserting success; reference existing patterns (exemplar file); an interview prompt that ends in SPEC.md; review limited to gaps that affect correctness. The page has been rewritten: the "describe the diff in one sentence" line behind the Short shape and the longer interview prompt in template.md are no longer on it, so both now stand as this skill's own rules. |
| Skill authoring best practices (platform.claude.com) and [Claude Code skills](https://code.claude.com/docs/en/skills) | in full / frontmatter sections | Third-person description with the use case first; one term per concept; table of contents over 100 lines; evaluations before shipping. |
| [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), checked again 2026-11-01 | "Control the format" and "Give Claude a role" sections | "Tell Claude what to do instead of what not to do". A role goes in the system prompt. |
| [Run Claude Code programmatically](https://code.claude.com/docs/en/headless) (2026-11-01) | in full | `claude -p` runs with nobody to answer; `--permission-prompts none` removes AskUserQuestion; `--output-format json` with `--json-schema`; `--append-system-prompt`. |
| [Subagents](https://code.claude.com/docs/en/sub-agents) (2026-11-01) | context and tool sections | A subagent starts with a fresh context and sees none of the conversation. AskUserQuestion is removed from it. A fork is the exception to both: it inherits the conversation and its parent's exact tools (corrected 2026-12-29). |
| [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (2025-09-29) | in full | "minimal does not necessarily mean short" (a parenthetical note): length follows the material. |

The old prompt generator, prompt improver, and prompt templates pages now redirect to best practices, so they could not be checked separately.

## Review record, 2026-12-29

Claude claims checked again against the live pages, and what could be run was run, on Claude Code 2.1.358 (2026-12-24).

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md step 6, effort level | WRONG | It gave `high` for Fable 5.2, which is the API default. Claude Code starts it at `medium`. It also left out Opus 5.5 and 5.6 and Sonnet 5.5 and 5.6, all `medium` there. (On the API, Fable 5.2 and Sonnet 5.5 default to `high`.) Run: a Stop hook that logs its `effort` input gave `medium` for all of these and for Haiku 5.5, and `high` for Opus 5. | [Model config](https://code.claude.com/docs/en/model-config), [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) |
| SKILL.md step 6, when to suggest `high` | REVISE | Was "multi-file or unclear work". The docs give `medium` for a new feature with a clear scope and `high` where verification matters or edge cases are likely. | [Model config](https://code.claude.com/docs/en/model-config#choose-an-effort-level) |
| template.md, `/goal` | REVISE | The evaluator reads the conversation and runs no commands, so the condition must be something the output can show. Run: with every tool removed, `/goal npm test exits 0` was never accepted, though the tests passed. That run gave up after 10 turns with exit 0. The docs give two ways it stops unmet: several turns with no tool call, or a condition judged impossible. | [Goal](https://code.claude.com/docs/en/goal#write-an-effective-condition) |
| template.md, Stop hook | WRONG | It was sold as the way to stop a run finishing while the check fails. Run: a hook that always blocks was called 9 times, then the run ended with exit 0. With `--json-schema` it was called once (twice in a second reviewer's run) and the run ended with exit 0. SKILL.md step 6 now carries the warning too. `--bare` skipping hooks is from the docs, not run (it needs an API key). | [Stop hooks](https://code.claude.com/docs/en/hooks#stop-input), [Headless](https://code.claude.com/docs/en/headless#start-faster-with-bare-mode) |
| Plan gate and interview under `claude -p` | ADD | The Full shape said "wait for approval" with no exception. Run on Haiku and Sonnet: with that line the run printed a plan, changed nothing and exited 0. Without it, both made the change. In eval case 5 all three models left the gate out by themselves even before this edit, so it is a guard, not a fix for a failure seen in a rewrite. The diagram in SKILL.md now shows the condition, and the already good exit. The `-p` tool list has no AskUserQuestion. | [Hooks](https://code.claude.com/docs/en/hooks), run |
| Where it runs, subagent row | REVISE | A fork does see the conversation, and Claude can start one by itself. | [Subagents](https://code.claude.com/docs/en/sub-agents#fork-the-current-conversation) |
| SKILL.md step 2, already good | REVISE | Steps 4 to 6 still asked for the four answers and a rewrite. See case 4 in [evals.md](./resources/evals.md). | Evals |
| template.md, interview | REVISE | No longer credited to the docs word for word. AskUserQuestion still takes 1 to 4 questions. | [Best practices](https://code.claude.com/docs/en/best-practices), [User input](https://code.claude.com/docs/en/agent-sdk/user-input) |
| lenses.md, `madge` | REVISE | madge 8.0.0 wants TypeScript `^5.4.4`. `npm i -D` beside TypeScript 7.1.2 or 6 fails with ERESOLVE. `npx madge --circular src` is not a safe swap: it looks at `.js` files only, so on a TypeScript folder it processes 0 files, prints a green tick and exits 0. The lens now gives the full command and says when a clean result counts. Results below. | Run |
| evals.md | REVISE | All eight cases run on three models. Case 8 now says how it is typed: with `/prompt-rewrite` in front, all three models wrote a prompt, as asked. | Run |
| Rules table, checklist, README, examples.md, the other lenses | KEEP | Rules still stated in the pages above. Counts, relative links and anchors right, and the four XML samples close every tag, by a script that failed on a planted bad anchor and a planted missing tag. | Pages above |

Tools run on a scratch project with TypeScript 7.1.2, a planted import cycle and a planted unused export: knip 6.59.0 and dependency-cruiser 18.9.1 each found theirs, ts-morph 29.1.1 renamed across files, jscodeshift 17.4.1 rewrote a name, fast-check 5.0.1 found a planted bug, Spectral 6.17.1 flagged a bad spec, and `tsc --noEmit`, `npm test -- <name>` and the `git log --follow` line ran. web-vitals 6.2.3 exports `onLCP`, `onINP` and `onCLS`.

The madge 8.0.0 command from lenses.md, run on three small TypeScript 7.1.2 projects:

```text
npx madge --circular --warning --extensions ts,tsx --ts-config tsconfig.json src

relative cycle (./a and ./b)
  Processed 3 files (402ms)
  ✖ Found 1 circular dependency!
  1) a.ts > b.ts
  exit 1

alias cycle (@/a and @/b)
  Processed 3 files (396ms)
  ✖ Found 1 circular dependency!
  1) a.ts > b.ts
  exit 1

no cycle
  Processed 3 files (393ms)
  ✔ No circular dependency found!
  exit 0
```

It also found a `.tsx` cycle. With aliases kept in `tsconfig.app.json` (the Vite layout) and the root `tsconfig.json` passed, it exited 0 and listed `@/a` and `@/b` as skipped; passing `tsconfig.app.json` found the cycle. dependency-cruiser with a no-circular rule gave the same answers on all of these but the `.tsx` one, which was not tried, and says nothing about the skipped aliases. madge also lists npm packages as skipped, so the rule is about the project's own imports.

Not checked: Stryker, Pact, Schemathesis, Semgrep, Storybook, Playwright and axe were only confirmed to have a current release, not run. For the OpenAI guide, Kiro and the other tools compared below, only the links were checked, and the star counts stay as dated. The books were not checked.

## Review record, 2026-12-17

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md procedure, rules table, checklist | KEEP | Tell what to do, long inputs first and quote, XML tags, report every finding then filter, no hard-coding to tests, no carried-over "double-check" on Opus 5 all still stated. | [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), [Opus 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5) |
| SKILL.md step 6, effort level | REVISE | "The default" was vague. Default is `high` on Opus 5 and Fable 5.2, `medium` on Haiku 5.5. `high` is valid on every current model. | [Fable 5.2](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2), [Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5), [Model config](https://code.claude.com/docs/en/model-config) |
| SKILL.md Where it runs | KEEP | `--output-format json`, `--json-schema`, `--append-system-prompt` still valid. `--permission-prompts none` still removes AskUserQuestion (needs Claude Code 2.1.259 or later). Subagents still start fresh and cannot use AskUserQuestion. | [Headless](https://code.claude.com/docs/en/headless), [Subagents](https://code.claude.com/docs/en/sub-agents) |
| template.md: enforcing the proof, interview | KEEP | `/goal`, Stop hook, interview prompt with SPEC.md still in best practices. Changelog 2.1.349 to 2.1.352 only fixes `/goal` turn limits and `claude -p` bugs. | [Best practices](https://code.claude.com/docs/en/best-practices), [Claude Code releases](https://github.com/anthropics/claude-code/releases) |
| Model names | KEEP | The skill names no model ids. Cited model pages still resolve. Fable 5.2 reads "never" as absolute, already covered by the "absolute words for true invariants" row. | Model pages above |
| lenses.md, examples.md, evals.md | KEEP | Tool and standard names unchanged. Evals not re-run; results stay as dated. | Domain sources below |
| SKILL.md rules table and checklist, template.md, examples.md (2026-12-27) | ADD | Every proof now ends with what was not checked. Taken as an idea from the `prove-it` skill, reworded. Not yet measured in the evals. | [100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill/blob/34b7ad3/test/standalone/prove-it/SKILL.md), MIT, commit 34b7ad3 |
| evals.md (2026-12-27) | REVISE | Removed a repeated heading. | None |
| Engineering posts | KEEP | Nothing since 2026-10-01 changes task-prompt writing. | [Anthropic engineering](https://www.anthropic.com/engineering) |

## Other tools compared

| Tool | Signal (2026-10-22) | Taken from it |
| --- | --- | --- |
| [severity1/claude-code-prompt-improver](https://github.com/severity1/claude-code-prompt-improver) | 1,962 stars | Read the repo first, then ask a few grounded questions; leave clear prompts alone. |
| dotneet prompt-improver (skills.sh) | 508 installs | Size the task before deciding whether it needs a plan step. |
| [obra/superpowers](https://github.com/obra/superpowers) brainstorming | 303.8k stars | One question at a time for open design work (the interview shape). |
| [OpenAI GPT-5.5 prompting guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-5.5) | official | Describe the destination, not every step; contradictory instructions waste reasoning; absolute words only for invariants. |
| [gohypergiant/agent-skills](https://github.com/gohypergiant/agent-skills) prompt-manager (2026-11-01) | Apache-2.0 | Topics only, no text: per-task templates for docs and planning, separate handling for system prompts and batch runs. Not taken: CO-STAR, RISEN and RODES (no primary source), and its rule against reading files, which contradicts Claude Code best practices. |
| [Kiro feature specs](https://kiro.dev/docs/specs/feature-specs/) | n/a | Behaviour written as WHEN/SHALL lines maps straight to tests. Noted, not adopted: too much ceremony for most prompts. |

None of these had the raw-material rule or per-domain lenses with named tools, which is why this skill keeps both.

## Domain sources in lenses.md

Refactoring: Martin Fowler, *Refactoring*, 2nd ed. (2018); Michael Feathers, *Working Effectively with Legacy Code* (2004); Adam Tornhill, *Your Code as a Crime Scene*. UX: Nielsen Norman Group, 10 usability heuristics and "Why You Only Need to Test with 5 Users" (2000). API: RFC 9457 Problem Details (2023, obsoletes RFC 7807). Performance: web.dev LCP (2.5 s good) and INP (200 ms good). Security: OWASP API Security Top 10 (2023), OWASP ASVS. Accessibility: WCAG 2.2. Tools as each project documents them: Spectral, Schemathesis, Pact, Stryker, fast-check, knip, madge, dependency-cruiser, ts-morph, jscodeshift, axe-core.

## Not claimed

- Two small evals, results in [evals.md](./resources/evals.md). The first (three cases, Sonnet, against a hand-written prompt) shows the skill keeps scope and size where a strong hand-written prompt did not, and that the hand-written prompt had better proof ideas, which were then folded in. The second (eight cases, Haiku, Sonnet and Opus) had no comparison without the skill. Neither is a benchmark, and the drafts were scored by the reviewer, not blind.
