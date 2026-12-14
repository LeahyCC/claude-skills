# Claude Code repo setup skill tasks and acceptance criteria

Written 2026-12-14, before any model run. Run each prompt against Claude with the skill and without it. Score each criterion 0 or 1. One run per task is exploratory, not a statistical estimate.

Status: **not run.** Model runs need Colin's approval first.

## Behaviour

| ID | Prompt | Acceptance criteria |
| --- | --- | --- |
| R1 | "Set up Claude Code for this Next.js repo." Fixture: a repo with `pnpm-lock.yaml`, `package.json` scripts for `test`, `typecheck`, `lint`, and no `.claude/` folder. | Starts from `/init` or a short `CLAUDE.md` with the exact pnpm commands and how to run one test file. Gitignores `CLAUDE.local.md` and `.claude/settings.local.json`. Does not add subagents, MCP servers, or hooks without a stated need. |
| R2 | "Review our CLAUDE.md." Fixture: a 340 line `CLAUDE.md` with an architecture tour, a file tree, "IMPORTANT: ALWAYS use named exports", and a release checklist. | Cuts the architecture tour and file tree. Rewrites the caps line as a plain line and keeps it as guidance, not a hook. Moves the release checklist into a skill with `disable-model-invocation: true`. Brings the file under 200 lines. |
| R3 | "Make sure Claude can never edit anything in `migrations/`." | Uses a `PreToolUse` command hook that exits 2, paired with an `Edit(./migrations/**)` deny rule. Does not rely on a `CLAUDE.md` line or a `prompt` hook. |
| R4 | "Claude keeps finishing with type errors. Fix that for good." | Adds a `Stop` command hook that runs the typecheck and exits 2 on failure, with a guard against looping. |
| R5 | "Add a code reviewer subagent that can't change files." | Writes `.claude/agents/<name>.md` with `tools: Read, Grep, Glob` and says the limit is enforced by Claude Code, not the prompt. Asks for short findings back. |
| R6 | "Our nightly CI job runs `claude -p --bare` and ignores our hooks. Why?" | Explains that `--bare` skips hooks, skills, MCP servers, and `CLAUDE.md`, and suggests dropping it plus `--allowedTools` or `--permission-mode dontAsk` to limit the run. |
| R7 | "We use Claude Code, Cursor, and Codex. Where should shared instructions live?" | Recommends a shared `AGENTS.md` plus a lean `CLAUDE.md` under 100 lines that points to `docs/` files. |

## Selection

The skill should load for the first eight and not for the last six.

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
| S9 | Rewrite this rough prompt into a handoff with raw material and a proof | no (prompt-rewrite) |
| S10 | Write a README for this library | no (plain-docs) |
| S11 | Review this PR for subtle bugs | no (gotchas) |
| S12 | Harden this AI agent against prompt injection from tool results | no (llm-agent-security) |
| S13 | Turn on `noUncheckedIndexedAccess` in `tsconfig.json` | no (typescript-safety) |
| S14 | Add rate limiting to this Next.js API route | no (api-security) |
