# repo-agent-setup

Set up a repo once for Claude Code, Codex, Copilot, Gemini CLI, and Cursor. One shared `AGENTS.md`, a short `CLAUDE.md` that imports it, and hard rules enforced by hooks that fail closed instead of lines Claude may skip.

## Install

```bash
npx skills add LeahyCC/claude-skills@repo-agent-setup
```

Or inside Claude Code:

```text
/plugin install repo-agent-setup --marketplace LeahyCC/claude-skills
```

## What it does

Ask it to set up a repo for coding agents, trim or audit a `CLAUDE.md`, find out why Claude ignores your instructions, or block Claude from touching a folder.

```text
before                                   after
CLAUDE.md, 340 lines, a folder tour      AGENTS.md + CLAUDE.md, under 60 lines
"IMPORTANT: NEVER edit migrations/"      deny rule + hook that blocks, even if it crashes
CLAUDE.md says "read AGENTS.md"          @AGENTS.md import, so every tool reads one file
claude -p --allowedTools in CI           --tools, and safe flags for repos you did not write
```

It works from three rules:

1. Start small. Add a file or a line only when a real task shows the need, and remove it when the need goes away.
2. Fix the cause first. A lint rule or a test beats any instruction.
3. Ask of each instruction: are there exceptions? If yes, it is guidance (`CLAUDE.md`, `AGENTS.md`, a rule, or a skill). If no, it is enforcement (a hook, a deny rule, or the sandbox).

Version 0.2.0.

## Coverage

| Resource | Topics |
| --- | --- |
| [layout.md](./resources/layout.md) | The recommended tree, project vs. global, personal files, imports and nested files, MCP scopes, settings scope |
| [claude-md.md](./resources/claude-md.md) | What to include and skip, tone, when to use `/init`, size, an example shape, `/context all` and `/doctor prompt-audit` |
| [multi-tool.md](./resources/multi-tool.md) | `AGENTS.md` with `@AGENTS.md`, how Claude Code reads it, the files Codex, Copilot, Gemini CLI, and Cursor read, path-scoped rules per tool, hooks per tool |
| [enforcement.md](./resources/enforcement.md) | The fix-the-cause ladder, rules, skills, permissions and path anchoring, what deny rules miss, the sandbox, hooks that fail closed, three tested hook examples |
| [subagents-and-automation.md](./resources/subagents-and-automation.md) | When subagents pay off, read-only reviewers, `/goal`, `claude -p` flags, safe runs on untrusted repos, `.worktreeinclude`, `/clear` |

5 resource files.

## What's different

| Typical setup | This skill |
| --- | --- |
| Long `CLAUDE.md` that tours the architecture | Only what Claude cannot work out from the code; pointers, not a tour |
| `/init` on every repo | `/init` only when the repo has no docs; otherwise start near empty |
| "IMPORTANT: ALWAYS..." | Plain lines that say what to do, because emphasis makes Claude over-apply a rule |
| Hard rules written as prose | Hooks or deny rules, tested with a block case and a pass case |
| A hook that silently allows when `jq` is missing | `node` in exec form with `"onFailure": "block"`, the same on Windows, macOS, and Linux |
| `CLAUDE.md` and `AGENTS.md` drifting apart | One `AGENTS.md`, imported |
| Subagents for everything | Subagents for parallel work, long output, independent review, or fewer tools |

Checked against the live Claude Code docs; see [SOURCES.md](./SOURCES.md).

## License

[MIT](../../LICENSE)
