# Sources

Checked 2026-12-17. Rows added 2026-11-01 and 2026-12-27 are marked. Review record below.

## Anthropic

| Source | Read | Used for |
| --- | --- | --- |
| [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) | in full | Be explicit; give the reason; explicit action vs suggestion; XML tags; long inputs at the top; quote first; prefer general instructions over prescriptive steps; avoid test focus and hardcoding; read files before answering; overeagerness. Self-check: Opus 5 verifies without being told, and carried-over verification instructions cause over-verification. |
| Model pages: [Opus 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5), Opus 5.5, Fable 5, [Fable 5.1](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1), Sonnet 5.5 and Haiku 5.5 (sections) | mostly in full | Say a disagreement in a sentence and continue as asked. Follow-up bugs are reported, not fixed. Tests only where the repo keeps them. Report every finding, filter in a second pass. Tag each pasted block. Complete spec up front. Haiku 5.5 at `low` and `medium` effort sometimes reports a change as done without running a check, so a named proof matters there. |
| [Develop tests / success criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests) (the old define-success URL redirects here) | criteria and grading sections | Specific, measurable proof instead of "good performance". |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | in full | Give a check Claude can run; `/goal`, Stop hook, verification subagent; show evidence rather than asserting success; "If you could describe the diff in one sentence, skip the plan"; reference existing patterns (exemplar file); the interview prompt and SPEC.md; adversarial review limited to correctness. |
| Skill authoring best practices (platform.claude.com) and [Claude Code skills](https://code.claude.com/docs/en/skills) | in full / frontmatter sections | Third-person description with the use case first; one term per concept; table of contents over 100 lines; evaluations before shipping. |
| [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), checked again 2026-11-01 | "Control the format" and "Give Claude a role" sections | "Tell Claude what to do instead of what not to do". A role goes in the system prompt. |
| [Run Claude Code programmatically](https://code.claude.com/docs/en/headless) (2026-11-01) | in full | `claude -p` runs with nobody to answer; `--permission-prompts none` removes AskUserQuestion; `--output-format json` with `--json-schema`; `--append-system-prompt`. |
| [Subagents](https://code.claude.com/docs/en/sub-agents) (2026-11-01) | context and tool sections | A subagent starts with a fresh context and sees none of the conversation. AskUserQuestion is removed from every subagent. |
| [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (2025-09-29) | in full | "minimal does not necessarily mean short" (a parenthetical note): length follows the material. |

The old prompt generator, prompt improver, and prompt templates pages now redirect to best practices, so they could not be checked separately.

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

- One small eval on Sonnet (three cases, results in [evals.md](./resources/evals.md)). It shows the skill keeps scope and size where a strong hand-written prompt did not, and that the hand-written prompt had better proof ideas, which were then folded in. Three cases is not a benchmark; Haiku and Opus are not yet run.
