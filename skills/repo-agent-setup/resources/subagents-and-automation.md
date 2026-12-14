# Subagents, verification, and automation

Contents:

- [Subagents](#subagents)
- [Verification](#verification)
- [Scripts and CI](#scripts-and-ci)
- [Worktrees](#worktrees)
- [Clearing context](#clearing-context)

## Subagents

Subagents are optional and cost extra tokens.

| Good reason | Not a reason |
| --- | --- |
| Parallel work | "Protect the context window" |
| Keeping noisy output out of your way | Getting a better answer by delegating |
| Independent review | |

**Read-only reviewer.** Give a custom subagent only `tools: Read, Grep, Glob`. Claude Code enforces that limit, not the prompt.

```markdown
---
name: reviewer
description: Reviews a diff for correctness bugs. Read-only.
tools: Read, Grep, Glob
---

Review the change for correctness. Reply with a short list of findings, each with a file and line.
```

**Fresh review.** A reviewer helps because it has not seen your reasoning. `/code-review` reviews the diff in a fresh subagent.

**Cost control.** Ask for short summaries back, and check `/usage` to see which subagent types earn their cost.

**Organization.** `.claude/agents/` is scanned recursively, so you can use subfolders like `agents/review/`. A subagent's identity comes only from its `name` frontmatter field, not its file name or folder.

## Verification

- Give Claude a check to run. For example: "run the auth tests after, and keep going until they pass".
- `/goal` makes a separate model check a condition after every turn. This helps long background runs.

```text
/goal all tests in tests/auth pass and lint is clean
```

- For a check with zero exceptions, a `Stop` hook is the enforced version. See [enforcement.md](./enforcement.md#hooks).

## Scripts and CI

| Flag | Effect |
| --- | --- |
| `claude -p "prompt"` | Runs once and exits |
| `--bare` | Skips hooks, skills, MCP servers, and `CLAUDE.md`. Do not use it for a run that needs those. |
| `--allowedTools` | Limits which tools the run can use |
| `--permission-mode dontAsk` | Limits what the run can do without a person there to approve |

## Worktrees

- `.worktreeinclude` copies small gitignored files, like `.env.local`, into new worktrees.
- Avoid putting `node_modules` there. Keep the install command in `CLAUDE.md` instead.

```text
.env.local
```

## Clearing context

Run `/clear` between tasks. A focused context gives better answers and costs less.
