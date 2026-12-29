# One setup for every coding agent

Keep one shared instruction file that every agent reads, and put each tool's extras in its own file.

Contents:

- [The pattern](#the-pattern)
- [How Claude Code reads AGENTS.md](#how-claude-code-reads-agentsmd)
- [Per-tool files](#per-tool-files)
- [Path-scoped rules in each tool](#path-scoped-rules-in-each-tool)
- [Hooks in each tool](#hooks-in-each-tool)
- [Keep them in step](#keep-them-in-step)

## The pattern

```text
repo/
├── AGENTS.md                         # shared: commands, gotchas, decisions
├── CLAUDE.md                         # @AGENTS.md, then Claude-only lines
├── .claude/settings.json             # Claude hooks and permissions
├── .github/copilot-instructions.md   # if Copilot needs more, or runs where AGENTS.md is not read
└── .gemini/settings.json             # tells Gemini CLI to read AGENTS.md
```

`AGENTS.md` follows the same rules as a good `CLAUDE.md`: exact commands, what the code does not show, no tour. See [claude-md.md](./claude-md.md).

`CLAUDE.md` is a real file, not a symlink:

```markdown
@AGENTS.md

## Claude Code
Use plan mode for changes under `src/billing/`.
```

Enforcement stays per tool. Hooks and deny rules live in `.claude/settings.json`; other agents have [their own hooks](#hooks-in-each-tool). Do not write a hard rule only in `AGENTS.md` and assume it holds.

## How Claude Code reads AGENTS.md

Claude Code reads `AGENTS.md` on its own (v2.1.277 or later), but only when no `CLAUDE.md` is in charge:

| The repo has | Claude reads |
| --- | --- |
| `AGENTS.md` (or `.claude/AGENTS.md`), and no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` in the start folder or above | `AGENTS.md` |
| `AGENTS.md` and any of those three | The `CLAUDE.md` files only |
| A `CLAUDE.md` that starts with `@AGENTS.md` | Both, through the import |

That is why the import is the default here:

- **It survives `CLAUDE.local.md`.** A personal `CLAUDE.local.md` counts as a `CLAUDE.md`, so without the import it silently turns `AGENTS.md` off for that person.
- **A sentence is not an import.** "Read AGENTS.md first" in `CLAUDE.md` loads nothing; Claude opens the file only if it decides to.
- **No symlink.** On Windows, Git checks a committed symlink out as a one-line text file unless `core.symlinks` is on, so that clone loses every instruction. Claude's Edit tool also refuses to write through a symlink.
- **Older versions and some sessions** (before v2.1.277, before v2.1.281 on Bedrock or with telemetry off, or with the built-in AGENTS.md plugin turned off) read `CLAUDE.md` only. The import works there too.

A person can also set **Project instructions** to `claude-md-and-agents-md` in `/config` to read both. That setting is read from user settings, managed settings, or a `--settings` file, not from the repo, so it cannot be the team default.

Claude Code does not read `AGENTS.local.md`, `AGENTS.override.md`, or anything under `.agents/`.

Check it worked: run `/context all` in a new session and look for both files under **Memory files**.

## Per-tool files

| Tool | Shared file | Its own files | Notes |
| --- | --- | --- | --- |
| Claude Code | `AGENTS.md` (directly, or through `@AGENTS.md`) | `CLAUDE.md`, `.claude/` | See above |
| OpenAI Codex | `AGENTS.md`, from the git root down to the start folder | `AGENTS.override.md` per folder | One file per folder: override, then `AGENTS.md`, then fallback names. 32 KiB combined by default (`project_doc_max_bytes`). Extra names in `~/.codex/config.toml` under `project_doc_fallback_filenames` |
| GitHub Copilot | `AGENTS.md`, nearest one wins | `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md` | Copilot Chat reads `AGENTS.md` in VS Code, but not in JetBrains, Visual Studio, Xcode, Eclipse, or on github.com. If your team uses those, put the shared lines in `.github/copilot-instructions.md` too. On github.com, path-scoped files work in the cloud agent and code review. The cloud agent, code review, and Copilot CLI also accept a root `CLAUDE.md` or `GEMINI.md` |
| Gemini CLI | `AGENTS.md`, once configured | `GEMINI.md` | Default file is `GEMINI.md`. Add `"context": {"fileName": ["AGENTS.md", "GEMINI.md"]}` to `.gemini/settings.json`. Supports `@file.md` imports. Antigravity CLI replaced Gemini CLI for unpaid-tier and Google One users on 2026-06-18. Antigravity reads `AGENTS.md` with no setting, and scoped rules from `.agents/rules/*.md` |
| Cursor / Grok Build | `AGENTS.md`, root and subfolders | `.cursor/rules/*.mdc` | Cursor's rules docs now redirect to Grok Build's. In the Agents Window, plain `.md` files in `.cursor/rules/` are ignored. The Grok Build terminal app reads `*.md` from `.grok/rules/`, `.cursor/rules/`, and `.claude/rules/`, and top-level `.mdc` files from `.cursor/rules/`. An `.mdc` rule with `alwaysApply: true` loads in full, one with `globs` or a description loads only as a pointer to the file, and one with neither does not load. The app ignores the frontmatter in `.md` files, so a Claude rule with `paths:` loads in full every session. It loads no project rules until you trust the folder |

agents.md says `AGENTS.md` is used by over 60k open-source projects, and lists the tools that read it, including Codex, Copilot, Gemini CLI, and Cursor. The format is stewarded by the Agentic AI Foundation under the Linux Foundation.

## Path-scoped rules in each tool

The same idea, "load this only when working in `src/api/`", has a different home in each tool:

| Tool | File | Scope field |
| --- | --- | --- |
| Claude Code | `.claude/rules/api.md` | `paths:` |
| GitHub Copilot | `.github/instructions/api.instructions.md` | `applyTo:` |
| Cursor / Grok Build | `.cursor/rules/api.mdc` | `globs:` (comma-separated) |
| Codex | `src/api/AGENTS.md` | Loads only when Codex starts in `src/api/` or below |

A nested `src/api/AGENTS.md` is the one form most tools read. Claude Code reads a subfolder's `AGENTS.md` on its own only while no `CLAUDE.md` is in charge, so the root `CLAUDE.md` from [the pattern](#the-pattern) turns that off. Next to each nested `AGENTS.md`, add a `CLAUDE.md` that holds `@AGENTS.md`; it loads when Claude opens a file there. Codex reads only the files on the path from the git root to where it started.

## Hooks in each tool

A rule with no exceptions needs a hook in every tool the team uses. What happens when the hook itself breaks is different in each:

| Tool | Hooks live in | When the hook crashes or times out |
| --- | --- | --- |
| Claude Code | `.claude/settings.json` | The call runs, unless `"onFailure": "block"` |
| Codex | `.codex/hooks.json`, once the project is trusted and each person has approved the hook in `/hooks`. A new or changed hook is skipped until then | The call can run |
| GitHub Copilot (CLI and cloud agent) | `.github/hooks/*.json` | `preToolUse` blocks on a crash, but the call runs on a timeout |
| Gemini CLI | `.gemini/settings.json` | Only exit 2 blocks |
| Cursor / Grok Build | `.cursor/hooks.json`. The terminal app also reads `.grok/hooks/*.json`, and runs project hooks only after `/hooks-trust` or `--trust` | The call runs, unless `"failClosed": true` |

Copilot CLI and Grok Build also run the hooks in `.claude/settings.json`. The input can differ: a tool may name the file `path` instead of `file_path`, and a hook that finds no path lets the call through. Test the block case in each tool.

## Keep them in step

- Edit `AGENTS.md`, not the copies. The import means `CLAUDE.md` never needs the shared text.
- If you must keep tool-specific copies, generate them from one source with a sync tool such as Ruler (`@intellectronica/ruler` on npm; plain `ruler` is a different package) or `rulesync`, or add a CI check that fails when they drift.
- `/init` in Claude Code reads `.cursor/rules/`, `.cursorrules`, and `.github/copilot-instructions.md` into a first `CLAUDE.md`. With `CLAUDE_CODE_NEW_INIT=1` it also reads `AGENTS.md`, Windsurf, Cline, and Devin rules. `/import` copies another agent's setup in once.
