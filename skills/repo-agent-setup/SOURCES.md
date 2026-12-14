# Sources

First written from a write-up of the Claude Code docs. Every claim was then checked against the live pages on 2026-12-13, and the wrong ones were fixed.

## Claude Code docs

Checked 2026-12-13 at code.claude.com/docs/en/ (the `.md` version of each page).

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

Checked 2026-12-13.

| Source | Used for |
| --- | --- |
| [agents.md](https://agents.md/) | 23 tools listed, steward (Agentic AI Foundation, Linux Foundation) |
| [Codex: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | Discovery order, `AGENTS.override.md`, 32 KiB cap, fallback names |
| [GitHub Copilot: repository instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions) | `copilot-instructions.md`, `*.instructions.md` with `applyTo`, `AGENTS.md` support |
| [Gemini CLI: GEMINI.md](https://geminicli.com/docs/cli/gemini-md/) | Default file name, `context.fileName`, imports |
| [Grok Build rules](https://docs.grok.com/build/agents-window/rules) (cursor.com/docs/context/rules redirects here) | `.cursor/rules/*.mdc`, `AGENTS.md` at root and in subfolders, `.grok/rules/` |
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
- Version numbers (v2.1.277, v2.1.295) are as the docs stated them on 2026-12-13.
- Other agents' docs change often, and Cursor's moved to Grok Build during 2026. Re-check [multi-tool.md](./resources/multi-tool.md) before relying on a per-tool detail.
- Practitioner dates and claims were gathered by a research pass and not each re-read.
