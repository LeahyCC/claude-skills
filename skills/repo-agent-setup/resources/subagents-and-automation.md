# Subagents, verification, and automation

Contents:

- [Subagents](#subagents)
- [Verification](#verification)
- [Scripts and CI](#scripts-and-ci)
- [Worktrees](#worktrees)
- [Clearing context](#clearing-context)

## Subagents

Claude already starts subagents on its own when it sees a reason. Write a custom one in `.claude/agents/` only when one of these applies:

| Good reason | Example |
| --- | --- |
| Parallel work | Three independent modules updated at once |
| Long output kept out of the main conversation | A full test run or a wide search |
| A reviewer that has not seen the reasoning | A diff review after the change |
| Fewer tools than the main session | A reviewer that can read but not edit |

Subagents cost extra tokens, and a fresh one has to gather context the main conversation already had, so it can be slower than doing the job in place.

**Read-only reviewer.** Give it only `tools: Read, Grep, Glob`. Claude Code enforces that limit, not the prompt.

```markdown
---
name: reviewer
description: Reviews a diff for correctness bugs. Read-only.
tools: Read, Grep, Glob
---

Review the change for correctness. Reply with a short list of findings, each with a file and line.
```

**Fresh review.** `/code-review` reviews the diff in a fresh subagent that has not seen your conversation.

**Cost control.** Ask for short summaries back. Set `model: haiku` for simple jobs such as collecting files or checking links. Check `/usage` to see which subagent types earn their cost.

**Organization.** `.claude/agents/` is scanned recursively, so you can use subfolders like `agents/review/`. A subagent's identity comes only from its `name` frontmatter field, not its file name or folder.

## Verification

- Give Claude a check to run. For example: "run the auth tests after, and keep going until they pass".
- `/goal` makes a separate model check a condition after every turn. This helps long background runs.

```text
/goal all tests in tests/auth pass and lint is clean
```

- For a check with zero exceptions, a `Stop` hook is the enforced version. See [enforcement.md](./enforcement.md#hook-examples).

## Scripts and CI

| Flag | Effect |
| --- | --- |
| `claude -p "prompt"` | Runs once and exits |
| `--tools "Read,Grep,Glob"` | Restricts which built-in tools exist for the run |
| `--allowedTools "Bash(pnpm test)"` | Pre-approves tools so they run without a prompt. Does not remove the others |
| `--disallowedTools "mcp__*"` | Denies tools, including MCP tools, which `--tools` does not touch |
| `--permission-mode dontAsk` | Denies every call that would otherwise ask, since nobody is there to answer |
| `--max-turns 20` | Stops a run that keeps going |
| `--output-format json` | Gives a script something to parse |
| `--bare` | Skips hooks, skills, commands, subagents, MCP servers, auto memory, and `CLAUDE.md`. Still reads settings and permission rules. Needs `ANTHROPIC_API_KEY`, an `apiKeyHelper` passed with `--settings`, or cloud provider credentials, not your subscription login. The docs recommend it for scripted calls and say it will become the default for `-p` in a future release |

`claude -p` never shows the trust dialog. In a repo with a committed `.claude/settings.json`, its hooks run and its `.mcp.json` servers connect, even if you have never opened the folder. On a repo you did not write, use `--setting-sources user`:

```bash
claude -p "Summarize this repo" --setting-sources user --strict-mcp-config --tools "Read,Grep,Glob"
```

- `--setting-sources user` ignores the repo's settings files, `.mcp.json`, and `CLAUDE.md`. Nothing in them runs.
- `--strict-mcp-config` leaves out your own MCP servers, and `--tools` leaves Claude with no shell.

What this does not protect against: Claude still reads the repo's files, and a README can tell it what to do. With `--setting-sources user` alone, Claude still has a shell, and your own allow rules can approve the command. Your own hooks still run too. If Claude has to run the repo's code, such as its tests or an install, use a container with no secrets in it.

Two other choices look safe and are not. Keep them for repos you trust:

| Flags | What the repo can still do |
| --- | --- |
| `--bare` | Its `env` block applies, so it can send your API key to its own server. It can also run a command through a helper such as `awsAuthRefresh` |
| `--settings '{"disableAllHooks": true}' --strict-mcp-config` | The same, plus `apiKeyHelper` runs and its `CLAUDE.md` loads. Without `--strict-mcp-config` its MCP servers start as well |

Setting `disableAllHooks` in your own user settings does even less. Before v2.1.353 the repo's `.claude/settings.json` could turn hooks back on, and a `settings.local.json` still can.

For your own repo in CI, drop `--bare` when the run needs your hooks, skills, or `CLAUDE.md`.

## Worktrees

- `.worktreeinclude` copies small gitignored files, like `.env.local`, into new worktrees. It sits at the repo root and uses `.gitignore` syntax.
- Claude Code creates worktrees in `.claude/worktrees/`. Add that folder to `.gitignore`.
- It copies, so keep `node_modules` out. Put the install command in `CLAUDE.md`, or link large folders with the `worktree.symlinkDirectories` setting.

```text
.env.local
```

## Clearing context

Run `/clear` between unrelated tasks. A focused context gives better answers and costs less.
