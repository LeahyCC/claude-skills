---
name: repo-agent-setup
description: >
  Sets up or audits a repository for Claude Code: a short CLAUDE.md,
  CLAUDE.local.md, path-scoped rules in .claude/rules, skills, subagents,
  .mcp.json, .worktreeinclude, and .claude/settings.json permissions and
  hooks. Picks the right file for each instruction, keeps hard rules in
  hooks or deny rules instead of prose, and adds subagents only when they
  earn their cost. Use when someone asks to set up Claude Code in a repo,
  write or trim a CLAUDE.md or AGENTS.md, decide between a rule, skill,
  hook, or permission, add a .claude folder, review an existing Claude Code
  setup, or run Claude Code in scripts and CI. Not for rewriting a single
  task prompt (see prompt-rewrite).
---

# Claude Code repo setup

Start small. A plain first prompt in a fresh session usually does the right thing with no setup at all. Add each piece below only when a real need shows up.

Sources: [SOURCES.md](SOURCES.md)

## Decide where it goes

| You want to | Use | Detail |
| --- | --- | --- |
| Give project context and conventions | `CLAUDE.md` | [claude-md.md](./resources/claude-md.md) |
| Keep personal preferences out of git | `CLAUDE.local.md`, `.claude/settings.local.json` | [layout.md](./resources/layout.md) |
| Load an instruction only for part of the code | `.claude/rules/*.md` with `paths:` | [enforcement.md](./resources/enforcement.md) |
| Add a team procedure or a reusable `/name` prompt | `.claude/skills/<name>/SKILL.md` | [enforcement.md](./resources/enforcement.md) |
| Allow or block tool calls | `settings.json` permissions | [enforcement.md](./resources/enforcement.md) |
| Run a script before or after tool calls | `settings.json` hooks | [enforcement.md](./resources/enforcement.md) |
| Define a specialized subagent | `.claude/agents/*.md` | [subagents-and-automation.md](./resources/subagents-and-automation.md) |
| Connect external tools over MCP | `.mcp.json` | [layout.md](./resources/layout.md) |
| Copy small gitignored files into worktrees | `.worktreeinclude` | [subagents-and-automation.md](./resources/subagents-and-automation.md) |
| Share instructions with other coding agents | `AGENTS.md` plus a lean `CLAUDE.md` | [claude-md.md](./resources/claude-md.md) |

Full tree and scopes: [layout.md](./resources/layout.md).

## Guidance or enforcement

The first question for any instruction: are there exceptions?

```
has exceptions?
   yes -> CLAUDE.md, a rule, or a skill   (guidance Claude may decide does not apply)
   no  -> hook or deny rule               (enforced by Claude Code itself)
```

- "Prefer named exports" has plenty of exceptions, so it stays in `CLAUDE.md`.
- "Never edit `migrations/`" has none, so it becomes a `PreToolUse` hook plus a deny rule.
- Keep the enforced set small. Each hook or deny rule will occasionally fire wrongly.
- For enforcement, use `command`, `http`, or `mcp_tool` hooks. `prompt` and `agent` hooks ask another model, so they are not deterministic.

## Procedure

**New repo:**

1. Run `/init` for a first `CLAUDE.md`, then mostly remove lines. Keep it under 200 lines. See [claude-md.md](./resources/claude-md.md).
2. Add `CLAUDE.local.md` and `.claude/settings.local.json` to `.gitignore`.
3. Add `.claude/settings.json` only for permissions or hooks the whole team needs. Start from the example in [enforcement.md](./resources/enforcement.md).
4. Add rules, skills, subagents, and MCP servers one at a time, when a task shows the need.

**Audit an existing setup:**

1. Read `CLAUDE.md`, `.claude/`, `.mcp.json`, and `.gitignore`.
2. Flag each line or file against the review checklist below.
3. Report what to cut, what to move, and what to enforce. Cutting is the usual fix.

## Review checklist

- [ ] `CLAUDE.md` is under about 200 lines (under 100 when it sits beside an `AGENTS.md`)
- [ ] Every `CLAUDE.md` line is something Claude cannot work out from the code
- [ ] No architecture or file layout tour in `CLAUDE.md`
- [ ] No ALL CAPS or "IMPORTANT" emphasis
- [ ] Exact test, typecheck, and lint commands are listed, plus how to run a single test file
- [ ] Instructions for one area live in a rule with a `paths:` filter, not in `CLAUDE.md`
- [ ] Procedures (releases, runbooks, doc conventions) live in skills
- [ ] Skills with side effects set `disable-model-invocation: true`
- [ ] Rules with zero exceptions are hooks or deny rules, and that set is small
- [ ] Secrets files (`.env`, `secrets/`) are in `permissions.deny`
- [ ] `CLAUDE.local.md` and `settings.local.json` are gitignored
- [ ] Each subagent has a reason: parallel work, noisy output, or independent review
- [ ] Read-only reviewers limit `tools:` instead of relying on the prompt
- [ ] Scripted runs (`claude -p`) do not use `--bare` when they need hooks, skills, MCP, or `CLAUDE.md`
