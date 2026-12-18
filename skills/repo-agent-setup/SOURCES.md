# Sources

First written from a write-up of the Claude Code docs, then checked against the live pages on 2026-12-13 and again on 2026-12-17 (Claude Code v2.1.352). When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Review record, 2026-12-17

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md: routing table, ladder, procedure, checklist | KEEP | Still match the docs. `/context all`, `/doctor prompt-audit`, `--tools` vs `--allowedTools`, `onFailure: "block"` and the `@AGENTS.md` import re-read. | [memory](https://code.claude.com/docs/en/memory), [headless](https://code.claude.com/docs/en/headless), [hooks](https://code.claude.com/docs/en/hooks) |
| claude-md.md | KEEP, ADD | 200-line target, `@path` imports (4 hops, no context saved), `CLAUDE_CODE_NEW_INIT`, what `/init` and `/import` read: unchanged. Added: block-level HTML comments are stripped, and `/doctor prompt-audit` needs v2.1.283. | [memory](https://code.claude.com/docs/en/memory), [best-practices](https://code.claude.com/docs/en/best-practices) |
| layout.md | KEEP, ADD | Tree, scopes, `CLAUDE.local.md` and worktrees, MCP scopes, settings precedence, `$schema`, allow vs deny before trust: unchanged. Added the `CLAUDE_CONFIG_DIR` break from v2.1.347 and personal `~/.claude/rules/`. | [memory](https://code.claude.com/docs/en/memory), [settings](https://code.claude.com/docs/en/settings), [permissions](https://code.claude.com/docs/en/permissions) |
| multi-tool.md: Claude Code | REVISE | `.claude/AGENTS.md` is read like `AGENTS.md`. Added the v2.1.281 note for Bedrock and telemetry-off sessions. Project instructions values, user and managed scope only, and the files never read: unchanged. | [memory](https://code.claude.com/docs/en/memory) |
| multi-tool.md: Codex | KEEP | Override, one file per folder, 32 KiB, fallback names. The developers.openai.com URL now redirects to learn.chatgpt.com. Only part of the page was read verbatim. | [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |
| multi-tool.md: Copilot | REVISE | Said a root `CLAUDE.md` or `GEMINI.md` is accepted, without saying where. The cloud agent, code review and Copilot CLI accept them. VS Code Chat reads `AGENTS.md` only. | [Copilot repository instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions) |
| multi-tool.md: Gemini CLI | REVISE | Added the 2026-06-18 notice: Antigravity CLI replaced Gemini CLI for unpaid-tier and Google One users. `context.fileName` and `@` imports unchanged. | [GEMINI.md](https://geminicli.com/docs/cli/gemini-md/) |
| multi-tool.md: Cursor | REVISE | The pages do not say "Cursor, now Grok Build". The docs.cursor.com and cursor.com rules URLs redirect to Grok Build, so the heading now says that. Added that the terminal app also reads `.cursor/rules/*.md` and `.claude/rules/*.md`, and that `globs` is comma-separated. | [Grok Build rules](https://docs.grok.com/build/agents-window/rules) |
| multi-tool.md: agents.md | REVISE | The page gives no count of 23. It says over 60k open-source projects. Steward claim unchanged. | [agents.md](https://agents.md/) |
| enforcement.md: rules, skills, permissions, sandbox | KEEP | `paths` is the only rule field, deny beats allow, path anchors, `.claudeignore` has no effect, deny rules miss scripts, sandbox on macOS, Linux and WSL2 only, sandbox honours `Read` deny rules, strict mode on the `/sandbox` Overrides tab. | [permissions](https://code.claude.com/docs/en/permissions), [sandboxing](https://code.claude.com/docs/en/sandboxing), [sandbox-setup](https://code.claude.com/docs/en/sandbox-setup) |
| enforcement.md: hooks | REVISE, ADD | `onFailure` needs v2.1.328 for `mcp_tool` hooks and has no effect on `Stop` and `SubagentStop`. `if` takes one rule and is best-effort. The Stop cap of 8 resets when Claude calls a tool. Hook types, exec form with `args`, `agent` still experimental, exit 2 meanings: unchanged. | [hooks](https://code.claude.com/docs/en/hooks), [best-practices](https://code.claude.com/docs/en/best-practices) |
| subagents-and-automation.md | KEEP, ADD | `tools:` limit, recursive `.claude/agents/`, identity from `name`, `model: haiku`, `/goal`, `/clear`, `.worktreeinclude`, `worktree.symlinkDirectories`, `-p` flags, no trust dialog under `-p`: unchanged. Added that `--bare` is to become the default for `-p`. | [sub-agents](https://code.claude.com/docs/en/sub-agents), [headless](https://code.claude.com/docs/en/headless), [worktrees](https://code.claude.com/docs/en/worktrees) |
| Not added | none | New hook events (`Interrupt`, `PreSkillShellCommand`, `PermissionDenied`) and settings (`permissions.blockReadsOutsideWorkingDirectories`, managed `claudeMd`) exist, but the hook examples do not need them. `/code-review --stack` (v2.1.352) is outside the scope. | [hooks](https://code.claude.com/docs/en/hooks), [releases](https://github.com/anthropics/claude-code/releases) |

## Claude Code docs

Checked 2026-12-13 and again 2026-12-17 at code.claude.com/docs/en/ (the `.md` version of each page).

| Page | Used for |
| --- | --- |
| [best-practices](https://code.claude.com/docs/en/best-practices) | Start small, what goes in `CLAUDE.md`, `/init` then prune, no heavy emphasis, `/doctor` and `/doctor prompt-audit`, the example `settings.json`, the typecheck and Prettier hooks, deny rules and the sandbox, subagent reasons and cost, `model: haiku`, `/goal`, `/clear`, `.worktreeinclude` |
| [memory](https://code.claude.com/docs/en/memory) | Under 200 lines, `@path` imports, `CLAUDE.local.md` and worktrees, `.claude/rules/` with `paths:`, nested files, `claudeMdExcludes`, how `AGENTS.md` is read (v2.1.277+), the Project instructions setting, the Windows symlink warning, `/init` and `/import` from other tools, `CLAUDE_CODE_NEW_INIT`, `/context all` |
| [permissions](https://code.claude.com/docs/en/permissions) | allow, ask, deny, path anchoring, what deny rules cover in Bash, `.claudeignore` has no effect, what runs before a folder is trusted, safe `-p` runs |
| [hooks](https://code.claude.com/docs/en/hooks) | Hook types and events, exit code 2, `onFailure` (v2.1.295+), exec form with `args`, the `if` field, `stop_hook_active`, the 8-continuation Stop cap, `disableAllHooks`, `-p` and workspace trust |
| [sandboxing](https://code.claude.com/docs/en/sandboxing) | Platforms (macOS, Linux, WSL2) and what the sandbox limits |
| [settings](https://code.claude.com/docs/en/settings) | Settings scopes, managed settings, `settings.local.json` and global git excludes, settings read from the start folder, `$schema` |
| [skills](https://code.claude.com/docs/en/skills) | Name and description per session, `disable-model-invocation`, commands merged into skills |
| [sub-agents](https://code.claude.com/docs/en/sub-agents) | `tools:` limits, recursive scan of `.claude/agents/`, identity from `name` |
| [headless](https://code.claude.com/docs/en/headless) and [cli-reference](https://code.claude.com/docs/en/cli-reference) | `claude -p`, `--bare` and what it skips, `--tools` vs `--allowedTools`, `--disallowedTools`, `--max-turns`, `--permission-mode dontAsk` |
| [mcp](https://code.claude.com/docs/en/mcp) | Scopes, `${VAR}` expansion, approval of `.mcp.json` servers |

## Other agents

Checked 2026-12-13 and again 2026-12-17.

| Source | Used for |
| --- | --- |
| [agents.md](https://agents.md/) | Over 60k open-source projects, nearest file wins, steward (Agentic AI Foundation, Linux Foundation) |
| [Codex: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) (developers.openai.com/codex/guides/agents-md redirects here) | Discovery order, `AGENTS.override.md`, 32 KiB cap, fallback names |
| [GitHub Copilot: repository instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions) | `copilot-instructions.md`, `*.instructions.md` with `applyTo`, `AGENTS.md` support, which surfaces also take `CLAUDE.md` and `GEMINI.md` |
| [Gemini CLI: GEMINI.md](https://geminicli.com/docs/cli/gemini-md/) | Default file name, `context.fileName`, imports, the 2026-06-18 Antigravity CLI notice |
| [Grok Build rules](https://docs.grok.com/build/agents-window/rules) (docs.cursor.com/context/rules and cursor.com/docs/context/rules redirect here) | `.cursor/rules/*.mdc`, `globs`, `AGENTS.md` at root and in subfolders, terminal app reads `.grok/rules/`, `.cursor/rules/`, `.claude/rules/` |
| [git-config: core.symlinks](https://git-scm.com/docs/git-config) | Symlinks checked out as plain files |

## Practitioners

Used where they add a step the docs leave out. Positions, not specs.

| Source | Used for |
| --- | --- |
| Gloaguen et al., [arXiv 2602.11988](https://arxiv.org/abs/2602.11988), 2026 | Model-written context files raise cost without raising success; measure before keeping a file |
| Addy Osmani, [AGENTS.md](https://addyosmani.com/blog/agents-md/) (Feb 2026) and [Audit your agent files](https://addyosmani.com/blog/audit-your-agent-files/) (Aug 2026) | Skip `/init` when docs exist; "could the agent find this in the code?"; fix the cause first; remove lines once fixed |
| HumanLayer, [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) (Nov 2025) | Linters over instructions; pointers, not copies |
| OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/) (Feb 2026) | A short map that points to `docs/`, not a manual |
| Shrivu Shankar, [How I use every Claude Code feature](https://blog.sshh.io/p/how-i-use-every-claude-code-feature) (Nov 2025) | Every "never" names an alternative |
| Mitchell Hashimoto, [My AI adoption journey](https://mitchellh.com/writing/my-ai-adoption-journey) (Feb 2026) | Add a line each time the agent repeats a mistake |

## Not claimed

- The hook script in [enforcement.md](./resources/enforcement.md) was written for this skill. Its behaviour is tested by `reviews/repo-agent-setup/checks/check-skill.mjs`; its use inside a live Claude Code session was not.
- Version numbers (v2.1.277, v2.1.281, v2.1.283, v2.1.295, v2.1.328, v2.1.347) are as the docs stated them on 2026-12-17. The changelog from v2.1.331 down to v2.1.277 was not read line by line.
- Other agents' docs change often, and Cursor's rules docs now redirect to Grok Build. The pages do not explain the relationship, so the skill states only the redirect. Re-check [multi-tool.md](./resources/multi-tool.md) before relying on a per-tool detail.
- Practitioner dates and claims were gathered by a research pass and not each re-read.
