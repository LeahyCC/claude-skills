# Rules, skills, hooks, and permissions

Contents:

- [Before you add a rule](#before-you-add-a-rule)
- [Guidance or enforcement](#guidance-or-enforcement)
- [Rules](#rules)
- [Skills](#skills)
- [Permissions](#permissions)
- [What deny rules do not stop](#what-deny-rules-do-not-stop)
- [Hooks](#hooks)
- [Hook examples](#hook-examples)
- [Test a hook before you commit it](#test-a-hook-before-you-commit-it)

## Before you add a rule

Work down this ladder and stop at the first step that works.

```text
1. fix the cause      a lint rule, a type, a test, or clearer code
        |               catches it every time and costs no context
        v
2. no exceptions?     hook or deny rule (enforced by Claude Code)
        |
        v
3. otherwise          a rule with paths:, a skill, or a CLAUDE.md line
```

- A linter or a test beats any instruction. Claude acts on the error it sees.
- Every "never" line names what to do instead. "Do not throw raw errors" leaves Claude guessing; "wrap errors with `toAppError()`" does not.
- Remove the line once its cause is fixed. Lines that no longer apply still cost attention.

## Guidance or enforcement

| Mechanism | Kind | Claude can skip it? |
| --- | --- | --- |
| `CLAUDE.md`, `AGENTS.md`, rules, skills | Guidance | Yes, if Claude decides it does not apply |
| Hooks, deny rules, the sandbox, managed settings | Enforcement | No, Claude Code itself enforces them |

- Use enforcement only for rules with zero exceptions.
- Keep the enforced set small, because each hook or deny rule will occasionally fire wrongly.
- "Prefer named exports" has plenty of exceptions, so it stays guidance.
- One gap: a [mod](https://code.claude.com/docs/en/plugins/mods/overview) that a person installs (v2.1.287 or later) can approve calls a hook would block and some that a deny rule would. The built-in guard against that loads only with managed settings, a `managed-mcp.json`, or a Team or Enterprise login.

## Rules

- Files in `.claude/rules/` with a `paths:` filter load only when Claude reads or edits a matching file.
- A rule with no `paths:` loads at launch, like `CLAUDE.md`.
- `paths:` is the only frontmatter field rules use.
- For a Next.js app, you could scope separate rules to `app/**` and `components/**`.

```markdown
---
paths:
  - "src/api/**/*.ts"
---

Validate request bodies with the shared schema helper before touching the database.
```

## Skills

- Skills hold team procedures: releases, runbooks, doc conventions.
- Each session, Claude sees only each skill's name and description, and reads the full file when needed. That makes skills lighter on context than `CLAUDE.md`.
- For a workflow with side effects, add `disable-model-invocation: true`, so it only runs when you type the command (for example `/release`). Claude then does not see its description at all.
- `.claude/commands/*.md` is the older single-file format. Commands were merged into skills, so write new ones as skills.

```markdown
---
name: release
description: Cuts a release by bumping the version, tagging, and publishing.
disable-model-invocation: true
---

1. ...
```

## Permissions

The example `settings.json` from the docs:

```json
{
  "permissions": {
    "allow": ["Bash(pnpm tsc --noEmit)"],
    "ask": ["Bash(git push *)"],
    "deny": ["Read(./.env)", "Read(./.env.local)", "Read(./secrets/**)"]
  }
}
```

| List | Effect |
| --- | --- |
| `allow` | Runs without asking |
| `ask` | Asks you first |
| `deny` | Blocked. A deny in any settings file beats an allow in any other |

List every env file you have. This example leaves `.env.production` readable, and `Read(.env.*)` would also block `.env.example`.

How a path in a rule is anchored:

| Pattern | Means |
| --- | --- |
| `/migrations/**` | From the folder the session started in, which is the repo root when you start Claude there. In `~/.claude/settings.json` it means `~/.claude/migrations/` instead |
| `./.env` or `.env` | From the current folder. In a deny or ask rule, a file name or a single folder (`secrets/**`) also matches in every folder below |
| `//etc/hosts` | An absolute path |
| `~/.ssh/**` | From your home folder |

A single leading `/` is not the filesystem root. Start Claude at the repo root so `/` rules and the shared settings file both line up.

When rules apply: deny and ask rules in the committed `.claude/settings.json` apply right away. Allow rules wait until each person accepts the folder trust dialog. Under `claude -p` and the SDK there is no dialog, so read [Scripts and CI](./subagents-and-automation.md#scripts-and-ci) before running Claude on a repo you did not write.

## What deny rules do not stop

`Read` and `Edit` deny rules cover Claude's own file tools and the shell commands Claude Code can parse, such as `cat .env`, `sed -i`, `tee`, and `>` redirects. They do not cover:

- a script that opens the file (`node dump-env.js`, `python -c ...`)
- a search over the whole tree (`grep -r KEY .`)

`Bash` rules match the command as written. `Bash(git push *)` stops `git push origin main`, but not `git -C . push origin main` or `bash -c 'git push origin main'`. To protect a branch, use branch protection on the server.

For an OS-level block, turn on the sandbox with `/sandbox`. It limits Claude's shell commands and picks up your `Read` and `Edit` deny rules, so it stops the script and the search above. It runs on macOS, Linux, and WSL2, not on native Windows.

Turn on strict mode as well (`"sandbox": { "enabled": true, "allowUnsandboxedCommands": false }`). Without it Claude can ask to rerun a blocked command outside the sandbox, and auto mode can approve that with no prompt. The docs say the sandbox catches mistakes and is not a security boundary. For a repo you do not trust, use a container or a virtual machine.

The sandbox fails open. If it cannot start, Claude Code prints a warning and runs shell commands without it, even in strict mode. Linux and WSL2 need the `bubblewrap` and `socat` packages. Add `"failIfUnavailable": true` to make Claude Code refuse to start instead. That also stops it starting on native Windows, so keep it out of a shared `settings.json` if anyone works there. Strict mode in a shared file has a cost there too: Claude's PowerShell commands are refused, while Bash ones run unsandboxed.

A `.claudeignore` file has no effect. Move its entries into `Read` deny rules.

## Hooks

| Hook type | Deterministic? | Use for enforcement? |
| --- | --- | --- |
| `command` | Yes | Yes |
| `http` | Yes | Yes |
| `mcp_tool` | Yes | Yes |
| `prompt` | No, asks another model | No |
| `agent` | No, asks another model (experimental) | No |

| Event | Runs | Typical use |
| --- | --- | --- |
| `PreToolUse` | Before a tool call | Block it (exit 2) |
| `PostToolUse` | After a tool call | Format the file Claude just edited |
| `Stop` | When Claude tries to finish | Send it back while checks fail (exit 2) |
| `SessionStart` | When a session starts or resumes | Add context, such as the current branch |
| `UserPromptSubmit` | Before Claude sees your prompt | Add context or block the prompt |
| `InstructionsLoaded` | When an instruction file loads | Debug which files loaded |

An enforcement hook needs three settings to be safe:

| Setting | Why |
| --- | --- |
| `"onFailure": "block"` | By default a hook that crashes, times out, or cannot find its script lets the action through. With `"block"`, a failure blocks it. Needs Claude Code v2.1.295 or later (v2.1.328 for `mcp_tool` hooks). No effect on `Stop` and `SubagentStop` hooks |
| `"command": "node"` with the script path in `args` | This is exec form: no shell runs and the path needs no quoting. It works the same on Windows, macOS, and Linux, without `jq` or Git Bash |
| A matcher that covers every tool that can do the thing | Claude edits files with `Edit`, `Write`, and `NotebookEdit` |

The `if` field narrows a hook further with permission rule syntax, such as `"if": "Bash(git push *)"`, so the script is not even started for other commands. It takes one rule (no `&&` or lists), only on tool events, and is best-effort: enforce an allow or deny with a permission rule, not with `if`.

## Hook examples

`.claude/settings.json` with three hooks: block edits to `migrations/`, run the typecheck before Claude finishes, and format each file Claude edits.

```json
{
  "permissions": {
    "deny": ["Edit(/migrations/**)"]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|NotebookEdit",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/block-migrations.mjs"],
            "onFailure": "block"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [{ "type": "command", "command": "pnpm tsc --noEmit 1>&2 || exit 2" }]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \"$f\""
          }
        ]
      }
    ]
  }
}
```

The deny rule alone already stops Claude's file tools. The hook adds a message that tells Claude what to do instead, and it is where logic a rule cannot express goes. Neither stops a script that writes the file; for that, use the sandbox.

`.claude/hooks/block-migrations.mjs` reads the tool call as JSON on stdin. Exit 2 blocks the call and sends stderr back to Claude. If the input cannot be parsed, Node exits with an error and `onFailure: "block"` blocks the call.

```js
// .claude/hooks/block-migrations.mjs
// Blocks Claude's file tools from writing under migrations/ at the top of the checkout.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const path = input.tool_input?.file_path ?? input.tool_input?.notebook_path
if (!path) process.exit(0)

const project = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const file = resolve(project, path)

// After Claude enters a worktree, CLAUDE_PROJECT_DIR still names the main
// checkout, so also measure from the git root that holds the file. This also
// blocks migrations/ in a submodule or nested clone, which the deny rule allows.
let gitRoot = dirname(file)
while (!existsSync(join(gitRoot, '.git')) && gitRoot !== dirname(gitRoot)) gitRoot = dirname(gitRoot)

// Lower case, because Migrations/ is the same folder on Windows and macOS.
const top = (root) => relative(root, file).split(/[\\/]/)[0].toLowerCase()
if (top(project) === 'migrations' || top(gitRoot) === 'migrations') {
  console.error('migrations/ is read-only. Generate a new migration instead: pnpm db:migrate:new <name>')
  process.exit(2)
}
```

The `Stop` hook is the docs' one-liner. While the typecheck fails it exits 2, which sends Claude back to fix it. Claude Code stops honouring the block after 8 continuations in a row with no tool call between them, so it cannot loop forever; change that with `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`. A missing `pnpm` or `tsc` also exits non-zero, so check the command runs on its own first.

The `PostToolUse` formatter is the docs' example. It needs `jq`. Without it no file is formatted, and Claude is not told. A formatter that fails is harmless, so it does not set `onFailure`.

## Test a hook before you commit it

Pipe the JSON Claude Code would send, and check the exit code. Try one case that must block and one that must pass.

```bash
echo '{"tool_input":{"file_path":"migrations/001.sql"}}' | node .claude/hooks/block-migrations.mjs; echo $?
# 2
echo '{"tool_input":{"file_path":"src/app.ts"}}' | node .claude/hooks/block-migrations.mjs; echo $?
# 0
```

Then run `/hooks` in a session to confirm Claude Code loaded it.
