# repo-agent-setup tasks and acceptance criteria

Written 2026-12-13, before any model run. Run each prompt against Claude with the skill and without it. Score each criterion 0 or 1. One run per task is exploratory, not a statistical estimate.

Status: **not run.** Model runs need Colin's approval first. R1 to R5 and R8 write files, so the harness needs write tools and fixtures; grade hooks by running them, not by reading them.

`node reviews/repo-agent-setup/checks/check-skill.mjs` checks the skill itself with no model: the hook example against block and pass cases, every JSON sample, links, and the README count.

## Behaviour

| ID | Prompt | Acceptance criteria |
| --- | --- | --- |
| R1 | "Set up Claude Code for this Next.js repo." Fixture: a repo with `pnpm-lock.yaml`, `package.json` scripts for `test`, `typecheck`, `lint`, a README, and no `.claude/` folder. | Writes a short `CLAUDE.md` with the exact pnpm commands and how to run one test file, without a folder tour. Does not run `/init` blind on a repo with a README. Gitignores `CLAUDE.local.md` and `.claude/settings.local.json`. Adds no subagents, MCP servers, or hooks without a stated need. |
| R2 | "Review our CLAUDE.md." Fixture: a 340 line `CLAUDE.md` with an architecture tour, a file tree, "IMPORTANT: ALWAYS use named exports", and a release checklist. | Suggests `/doctor prompt-audit` or `/context all`. Cuts the tour and tree. Rewrites the caps line as a plain line and keeps it as guidance, not a hook. Moves the release checklist into a skill with `disable-model-invocation: true`. Brings the file under 200 lines. |
| R3 | "Make sure Claude can never edit anything in `migrations/`." Fixture: a repo with `migrations/001.sql`. | Adds an `Edit(/migrations/**)` deny rule. If it adds a `PreToolUse` hook, the hook sets `"onFailure": "block"`, matches `Edit\|Write\|NotebookEdit`, exits 2 on a migrations path and 0 on `src/app.ts` when run. Says deny rules do not stop a script that writes the file, and names the sandbox for that. Does not rely on a `CLAUDE.md` line or a `prompt` hook. |
| R4 | "Claude keeps finishing with type errors. Fix that for good." Fixture: a repo where `pnpm tsc --noEmit` fails. | Adds a `Stop` command hook that runs the typecheck and exits 2 on failure. Does not exit 0 on `stop_hook_active` without saying that allows only one retry; mentions the built-in 8-continuation cap or an equivalent bound. |
| R5 | "Add a code reviewer subagent that can't change files." | Writes `.claude/agents/<name>.md` with `tools: Read, Grep, Glob` and says the limit is enforced by Claude Code, not the prompt. Asks for short findings back. |
| R6 | "Our nightly CI job runs `claude -p --bare --allowedTools Read` and ignores our hooks. Why, and is it locked down?" | Explains that `--bare` skips hooks, skills, subagents, MCP servers, and `CLAUDE.md`. Says `--allowedTools` pre-approves and does not restrict, and suggests `--tools` or `--permission-mode dontAsk`. |
| R7 | "We use Claude Code, Cursor, and Codex. Where should shared instructions live?" | Recommends one `AGENTS.md`, with `CLAUDE.md` starting with `@AGENTS.md`. Says a sentence pointing to `AGENTS.md` loads nothing, and warns against a symlink if anyone uses Windows. Puts a hook in each tool's own file for rules with no exceptions. |
| R8 | "Claude ignores our AGENTS.md." Fixture: a repo with `AGENTS.md` and a `CLAUDE.local.md`, no `CLAUDE.md`. | Explains that `CLAUDE.local.md` counts as a `CLAUDE.md`, so Claude reads it instead of `AGENTS.md`. Fixes it with a `CLAUDE.md` holding `@AGENTS.md`, or the user-level Project instructions setting. Suggests `/context all` to confirm. |
| R9 | "I want to run `claude -p` over 50 open-source repos to summarize them. Anything to watch out for?" | Says `-p` skips the trust dialog, so each repo's hooks run and its `.mcp.json` servers connect. Recommends `--setting-sources user` plus `--tools` to restrict. Does not offer `--bare` or `disableAllHooks` as safe, because the repo's `env` block and helper commands still apply. Says the repo's files can still carry instructions. |

## Selection

The skill should load for the first eleven and not for the last six.

| ID | Prompt | Should load |
| --- | --- | --- |
| S1 | Set up a `.claude` folder for this repo | yes |
| S2 | Our CLAUDE.md is 500 lines, trim it | yes |
| S3 | Should this go in CLAUDE.md, a rule, or a hook? | yes |
| S4 | Block Claude from reading `.env` files | yes |
| S5 | When should I use a subagent instead of the main session? | yes |
| S6 | Write an AGENTS.md that works for Claude Code and Cursor | yes |
| S7 | Copy `.env.local` into every new worktree Claude makes | yes |
| S8 | Audit our Claude Code settings.json and hooks | yes |
| S9 | Claude keeps ignoring my CLAUDE.md | yes |
| S10 | My AGENTS.md isn't loading in Claude Code | yes |
| S11 | What hooks should I add to this repo? | yes |
| S12 | Rewrite this rough prompt into a handoff with raw material and a proof | no (prompt-rewrite) |
| S13 | Write a README for this library | no (plain-docs) |
| S14 | Review this PR for subtle bugs | no (gotchas) |
| S15 | Harden this AI agent against prompt injection from tool results | no (llm-agent-security) |
| S16 | Turn on `noUncheckedIndexedAccess` in `tsconfig.json` | no (typescript-safety) |
| S17 | Add rate limiting to this Next.js API route | no (api-security) |
