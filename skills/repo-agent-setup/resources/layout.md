# Layout

Where each Claude Code file lives, what it is for, and who it applies to. For which file to use for which job, see the table in [SKILL.md](../SKILL.md#decide-where-it-goes).

## Recommended tree

```text
repo/
├── AGENTS.md                 # shared with other agents (optional)
├── CLAUDE.md                 # short, committed; starts with @AGENTS.md if that exists
├── CLAUDE.local.md           # personal, gitignored
├── .mcp.json                 # team MCP servers
├── .worktreeinclude          # small gitignored files to copy into worktrees
└── .claude/
    ├── settings.json         # permissions, hooks, env (committed)
    ├── settings.local.json   # personal overrides (gitignored)
    ├── rules/*.md            # path-scoped instructions
    ├── skills/<name>/SKILL.md
    ├── agents/*.md           # subagents
    └── hooks/*.mjs           # scripts your hooks run
```

Most repos need only `CLAUDE.md` at first. Add the rest as needs show up.

`.claude/commands/*.md` still works but is the older format. Write new ones as skills.

## Project vs. global

| Location | Applies to | Committed? |
| --- | --- | --- |
| `repo/.claude/` | That repo | Mostly yes |
| `~/.claude/` (`CLAUDE.md`, and `rules/` for personal rules) | All your projects on your machine | No, it is yours |

If `CLAUDE_CONFIG_DIR` is set, instruction files in `~/.claude` can stop loading from v2.1.347. Add `@~/.claude/CLAUDE.md` to `$CLAUDE_CONFIG_DIR/CLAUDE.md`, and link `$CLAUDE_CONFIG_DIR/rules` to `~/.claude/rules`.

## Personal files

- `CLAUDE.local.md` holds your private preferences for one repo. You create it by hand and add it to `.gitignore`.
- It exists only in the checkout where you made it, so new worktrees do not have it. To share it across worktrees, keep the file in your home folder and import it: `@~/.claude/my-project.md`. Claude Code asks you to approve that import the first time you start an interactive session there. Until you do, and in `claude -p` runs before that, the file does not load.
- If the repo relies on Claude reading `AGENTS.md` directly, a `CLAUDE.local.md` turns that off for you. The `@AGENTS.md` import in `CLAUDE.md` avoids this; see [multi-tool.md](./multi-tool.md).
- `.claude/settings.local.json` is the same idea for settings. Claude Code adds it to your global git excludes when it creates the file, but listing it in `.gitignore` protects everyone else too.

```gitignore
CLAUDE.local.md
.claude/settings.local.json
```

## Imports and nested files

- `@path/to/file.md` in `CLAUDE.md` loads that file alongside it. Paths are relative to the file doing the importing, up to four hops deep.
- Imports do not save context: the whole file loads every session. Use them to share one file (such as `AGENTS.md`), not to shrink `CLAUDE.md`.
- A `CLAUDE.md` in a subfolder loads when Claude works in that folder. Useful in a monorepo; `claudeMdExcludes` skips ones you do not want.

## MCP servers

| Scope | Lives in | Shared? |
| --- | --- | --- |
| Local (default) | `~/.claude.json`, for this project | No |
| Project | `.mcp.json` in the repo | Yes, committed |
| User | `~/.claude.json` | No, all your projects |

- Keep secrets out of `.mcp.json`. Use `${VAR}` or `${VAR:-default}` and let each person set the variable.
- Claude Code asks each person before connecting a server from `.mcp.json`. A repo cannot approve its own servers. Under `claude -p` they connect without asking (see [subagents-and-automation.md](./subagents-and-automation.md#scripts-and-ci)).

## Settings scope

| File | Who it applies to | Notes |
| --- | --- | --- |
| `.claude/settings.local.json` | You alone | Gitignored |
| `~/.claude/settings.json` | You alone, every project | |
| `.claude/settings.json` | The whole repo | Deny and ask rules apply right away. Allow rules wait until each person accepts the folder trust dialog. Hooks wait too in an interactive session, but run at once under `claude -p` |
| Managed settings | The organization | Personal settings files cannot override them |

- Claude Code reads the shared `.claude/settings.json` from the folder the session starts in. Start Claude at the repo root, or the root settings do not load.
- Add `"$schema": "https://json.schemastore.org/claude-code-settings.json"` to get autocomplete and checking in your editor.
