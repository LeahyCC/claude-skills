# Layout

Where each Claude Code file lives, what it is for, and who it applies to.

## Recommended tree

```text
repo/
├── CLAUDE.md                 # short, committed
├── CLAUDE.local.md           # personal, gitignored
├── .mcp.json                 # team MCP servers
├── .worktreeinclude          # small gitignored files to copy into worktrees
└── .claude/
    ├── settings.json         # permissions, hooks, env (committed)
    ├── settings.local.json   # personal overrides (gitignored)
    ├── rules/*.md            # path-scoped instructions
    ├── skills/<name>/SKILL.md
    ├── agents/*.md           # subagents
    └── commands/*.md         # single-file prompts, same mechanism as skills
```

Most repos need only `CLAUDE.md` at first. Add the rest as needs show up.

## Which file for what

| You want to | Use |
| --- | --- |
| Give project context and conventions | `CLAUDE.md` |
| Allow or block tool calls | `settings.json` permissions or hooks |
| Run a script before or after tool calls | `settings.json` hooks |
| Keep personal overrides out of git | `settings.local.json` |
| Add a reusable `/name` prompt | `skills/<name>/SKILL.md` |
| Define a specialized subagent | `agents/*.md` |
| Connect external tools over MCP | `.mcp.json` |

## Project vs. global

| Location | Applies to | Committed? |
| --- | --- | --- |
| `repo/.claude/` | That repo | Mostly yes |
| `~/.claude/` | All your projects on your machine | No, it is yours |

## Personal files

- `CLAUDE.local.md` holds your private preferences for one repo.
- You create it by hand and add it to `.gitignore`.
- `.claude/settings.local.json` is the same idea for settings.

```gitignore
CLAUDE.local.md
.claude/settings.local.json
```

## AGENTS.md

- Claude Code can load an `AGENTS.md` in place of a `CLAUDE.md`.
- It can sit in the project root, in `.claude/`, or in any directory.
- For repos shared with other coding agents, see the multi-tool section in [claude-md.md](./claude-md.md).

## Settings scope

| File | Who it applies to | Notes |
| --- | --- | --- |
| `.claude/settings.local.json` | You alone | Gitignored |
| `~/.claude/settings.json` | You alone, every project | |
| `.claude/settings.json` | The whole repo | Deny rules apply right away. Allow rules and hooks wait until each person accepts the folder trust dialog. |
| Managed settings | The organization | Personal settings files cannot override them |
