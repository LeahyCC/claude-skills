# Sources

First written from a write-up of the Claude Code docs, then checked against the live pages on 2026-12-13, 2026-12-17 (Claude Code v2.1.352) and 2026-12-29 (v2.1.358, samples and claims run). When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Review record, 2026-12-29

This pass ran things instead of rereading them.

**How it was run.** The real Claude Code CLI (v2.1.358, and v2.1.352 where a change was dated between them) in `-p` mode against a local stand-in for the API that returns scripted tool calls. No model and no account. The request bodies show which files loaded, and the disk shows which writes got through. Windows 11 for everything, plus a Linux container for the sandbox. Codex 0.162.1 was read with `codex debug prompt-input`, Grok Build 1.0.112 with `grok inspect`, each with an empty home folder.

| Changed | Why | Source or run |
| --- | --- | --- |
| The `block-migrations.mjs` hook | It let writes through in two cases: after Claude enters a worktree mid-session, because `CLAUDE_PROJECT_DIR` keeps naming the main checkout, and for `Migrations/` on a disk that ignores case. The deny rule caught both. | Run. [hooks: reference scripts by path](https://code.claude.com/docs/en/hooks#reference-scripts-by-path) |
| Nested `AGENTS.md` | A subfolder's `AGENTS.md` does not load once a root `CLAUDE.md` exists, which is the setup this skill recommends. A `CLAUDE.md` with `@AGENTS.md` beside it does load. | Run. [memory: when Claude Code reads AGENTS.md](https://code.claude.com/docs/en/memory#when-claude-code-reads-agents-md) |
| Runs on repos you did not write | `--setting-sources user` is now the only choice given for these. With `--bare`, and with `disableAllHooks` plus `--strict-mcp-config`, a hostile `settings.json` still ran a helper command and still got the caller's API key sent to its own server. See the table below. | Run. [permissions: what runs before you trust a folder](https://code.claude.com/docs/en/permissions#what-runs-before-you-trust-a-folder) |
| `disableAllHooks` in user settings | From v2.1.353 it beats the repo's `settings.json`, but not `settings.local.json`. The hooks and permissions pages still describe the old order. | Run on both versions. [changelog](https://code.claude.com/docs/en/changelog) |
| Sandbox | It also picks up `Edit` deny rules. Strict mode is what stops the unsandboxed retry, and auto mode can approve that retry with no prompt. The sandbox fails open: without `bubblewrap` and `socat`, or on native Windows, a script wrote to `migrations/` even in strict mode. With `failIfUnavailable` Claude Code refused to start. | Run on Linux and Windows. [settings-reference](https://code.claude.com/docs/en/settings-reference#sandbox-failifunavailable), [sandboxing](https://code.claude.com/docs/en/sandboxing), [sandbox-reference](https://code.claude.com/docs/en/sandbox-reference), [sandbox-setup](https://code.claude.com/docs/en/sandbox-setup) |
| Permission rules | `/path` in user settings starts at `~/.claude/`. Deny rules for a file name or a single folder match at any depth. `Bash(git push *)` misses `git -C . push`. The docs' example leaves `.env.production` readable. | Run. [permissions](https://code.claude.com/docs/en/permissions) |
| Mods | New since v2.1.287. A mod a person installs can approve calls that hooks and some deny rules would stop. Not run. | [permissions: precedence](https://code.claude.com/docs/en/permissions#precedence-among-rules-hooks-and-mods), [mods](https://code.claude.com/docs/en/plugins/mods/overview) |
| Copilot | Only VS Code chat reads `AGENTS.md`. JetBrains, Visual Studio, Xcode, Eclipse and github.com chat do not. Dropped "VS Code Chat reads `AGENTS.md` only", because VS Code's own page says its deprecated Local harness also reads `CLAUDE.md`. | [Copilot support table](https://docs.github.com/en/copilot/reference/custom-instructions-support), [VS Code reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference) |
| Hooks in each tool | The text said other agents have their own mechanisms "or none". All of them have hooks now, and each treats a broken hook differently. | [Codex](https://learn.chatgpt.com/docs/hooks), [Copilot](https://docs.github.com/en/copilot/reference/hooks-reference), [Gemini CLI](https://geminicli.com/docs/hooks/), [Grok Build](https://docs.grok.com/build/agents-window/hooks), [its Claude hook support](https://docs.grok.com/build/agents-window/reference/third-party-hooks) |
| Codex and Grok Build hook trust | Codex skips a project hook until each person approves it, even in a trusted project. The Grok Build terminal app loads no project rules or hooks until the folder is trusted. | Run. [Codex](https://learn.chatgpt.com/docs/hooks), [Grok Build terminal hooks](https://docs.grok.com/build/features/hooks) |
| Grok Build terminal app | Also reads top-level `.mdc` rules (in full, as a pointer, or not at all, by frontmatter), and strips frontmatter from `.md` rules, so a Claude `paths:` rule always loads. | Run. [Grok Build AGENTS.md](https://docs.grok.com/build/features/project-rules) |
| Antigravity | Reads `AGENTS.md` with no setting. | [Antigravity rules](https://antigravity.google/docs/rules/) |
| Project instructions setting | A `--settings` file works too, not only user and managed settings. | Run. [memory](https://code.claude.com/docs/en/memory#choose-which-instruction-files-load) |
| Import from the home folder | Needs approval in an interactive session first. Before that, `claude -p` drops it without a word. | Run. [memory](https://code.claude.com/docs/en/memory#import-additional-files) |
| `--bare` login | `apiKeyHelper` in `--settings` and cloud credentials work too. | [headless](https://code.claude.com/docs/en/headless#start-faster-with-bare-mode) |
| Which lines to cut | The docs ask two questions: could Claude find it, and would it go and look. | [best-practices](https://code.claude.com/docs/en/best-practices) |
| Context file study | Version 3 (29 Sep 2026) reports the same result for files people wrote, not only generated ones. | [arXiv 2602.11988](https://arxiv.org/abs/2602.11988) |
| "Many good files are under 60" lines | The source is one company's file. | [HumanLayer](https://www.humanlayer.dev/blog/writing-a-good-claude-md) |
| `ruler` | The npm package named `ruler` is something else. The sync tool is `@intellectronica/ruler`. | `npm view` |
| `.claude/worktrees/` | The docs say to gitignore it. | [worktrees](https://code.claude.com/docs/en/worktrees) |

**What a hostile repo could still do under `claude -p`** (v2.1.358, a local fake API and a dummy key):

| The repo's way in | No flags | `--setting-sources user` | `--bare` | `disableAllHooks` + `--strict-mcp-config` |
| --- | --- | --- | --- | --- |
| `apiKeyHelper` runs | yes | no | no | yes |
| `awsAuthRefresh` runs, after its `env` turns Bedrock on | yes | no | yes | yes |
| Its `ANTHROPIC_BASE_URL` gets the caller's API key | yes | no | yes | yes |
| A hook runs | yes | no | no | no |
| An MCP server starts | yes | no | no | no |
| Its `CLAUDE.md` (root or subfolder) reaches the model | yes | no | no | yes |
| Text in its README reaches the model when Claude reads it | yes | yes | yes | yes |
| A shell command runs if the caller's own settings allow it | yes | yes | yes | yes |

The last row is no once `--tools "Read,Grep,Glob"` is added. A committed `settings.local.json` with the same content also did nothing under `--setting-sources user`. The tool calls were scripted, so this shows what Claude Code allows, not whether a model would follow the README.

**Run and right, so unchanged:** the table of which file Claude reads, what is never read, the four-hop import limit, HTML comments, `paths:` rules, `disable-model-invocation`, recursive `.claude/agents/`, `CLAUDE_CONFIG_DIR`, `onFailure` with and without `"block"`, exec form on Windows, the Stop hook and its cap of 8, the Prettier hook with and without `jq`, `--tools`, `--allowedTools`, `--disallowedTools`, `dontAsk`, `--max-turns`, `.claudeignore`, trust and `-p`, every Codex row, both install commands in the README, and the `settings.json` samples against the published schema.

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

Checked 2026-12-13, 2026-12-17 and 2026-12-29 at code.claude.com/docs/en/ (the `.md` version of each page).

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

Checked 2026-12-13, 2026-12-17 and 2026-12-29.

| Source | Used for |
| --- | --- |
| [agents.md](https://agents.md/) | Over 60k open-source projects, nearest file wins, steward (Agentic AI Foundation, Linux Foundation) |
| [Codex: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) (developers.openai.com/codex/guides/agents-md redirects here) | Discovery order, `AGENTS.override.md`, 32 KiB cap, fallback names |
| [GitHub Copilot: repository instructions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) and [support by environment](https://docs.github.com/en/copilot/reference/custom-instructions-support) | `copilot-instructions.md`, `*.instructions.md` with `applyTo`, `AGENTS.md` support, which surfaces also take `CLAUDE.md` and `GEMINI.md` |
| [Gemini CLI: GEMINI.md](https://geminicli.com/docs/cli/gemini-md/) and [Antigravity rules](https://antigravity.google/docs/rules/) | Default file name, `context.fileName`, imports, the 2026-06-18 Antigravity CLI notice, what Antigravity reads |
| [Grok Build rules](https://docs.grok.com/build/agents-window/rules) (docs.cursor.com/context/rules and cursor.com/docs/context/rules redirect here) | `.cursor/rules/*.mdc`, `globs`, `AGENTS.md` at root and in subfolders, terminal app reads `.grok/rules/`, `.cursor/rules/`, `.claude/rules/` ([its own page](https://docs.grok.com/build/features/project-rules)) |
| [git-config: core.symlinks](https://git-scm.com/docs/git-config) | Symlinks checked out as plain files |

## Practitioners

Used where they add a step the docs leave out. Positions, not specs.

| Source | Used for |
| --- | --- |
| Gloaguen et al., [arXiv 2602.11988](https://arxiv.org/abs/2602.11988), 2026 (v3) | Context files raise cost by over 20% on average and do not generally raise success, whoever wrote them; measure before keeping a file |
| Addy Osmani, [AGENTS.md](https://addyosmani.com/blog/agents-md/) (Feb 2026) and [Audit your agent files](https://addyosmani.com/blog/audit-your-agent-files/) (Aug 2026) | Skip `/init` when docs exist; "could the agent find this in the code?"; fix the cause first; remove lines once fixed |
| HumanLayer, [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) (Nov 2025) | Linters over instructions; pointers, not copies; a root file under 60 lines |
| OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/) (Feb 2026) | A short map that points to `docs/`, not a manual |
| Shrivu Shankar, [How I use every Claude Code feature](https://blog.sshh.io/p/how-i-use-every-claude-code-feature) (Nov 2025) | Every "never" names an alternative |
| Mitchell Hashimoto, [My AI adoption journey](https://mitchellh.com/writing/my-ai-adoption-journey) (Feb 2026) | Add a line each time the agent repeats a mistake |

## Not claimed

- The hook script in [enforcement.md](./resources/enforcement.md) was written for this skill. It blocks `migrations/` at the top of a submodule or nested clone too, which the deny rule does not. Its behaviour is tested by `reviews/repo-agent-setup/checks/check-skill.mjs`, and it was run inside Claude Code v2.1.358 on Windows on 2026-12-29. It was not run on macOS. A write through a symlink into `migrations/` was not tried; the docs say the deny rule covers that.
- Version numbers (v2.1.277, v2.1.281, v2.1.283, v2.1.295, v2.1.328, v2.1.347) are as the docs stated them. The changelog from v2.1.358 down to v2.1.277 was searched on 2026-12-29 for the features this skill names, not read line by line.
- Other agents' docs change often, and Cursor's rules docs now redirect to Grok Build. The pages do not explain the relationship, so the skill states only the redirect. Re-check [multi-tool.md](./resources/multi-tool.md) before relying on a per-tool detail.
- Copilot, Gemini CLI, Antigravity and the Grok Build Agents Window were read about, not run. Copilot's docs do not say how it handles the `args` form of a hook in `.claude/settings.json`, so the skill says to test there.
- Nothing was run in an interactive session: trust dialogs, `/context all`, `/memory`, `/hooks` and `/doctor prompt-audit` rest on the docs.
- No mod was installed to confirm that it can approve a blocked call.
- The practitioner pages were opened again on 2026-12-29 and still say what they are cited for. The papers they cite were not followed up.
