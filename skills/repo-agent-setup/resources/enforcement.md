# Rules, skills, hooks, and permissions

Contents:

- [Guidance or enforcement](#guidance-or-enforcement)
- [Rules](#rules)
- [Skills](#skills)
- [Permissions](#permissions)
- [Hooks](#hooks)
- [Hook examples](#hook-examples)

## Guidance or enforcement

| Mechanism | Kind | Claude can skip it? |
| --- | --- | --- |
| `CLAUDE.md`, rules, skills | Guidance | Yes, if Claude decides it does not apply |
| Hooks, deny rules, managed settings | Enforcement | No, Claude Code itself enforces them |

- Use enforcement only for rules with zero exceptions.
- Keep the enforced set small, because each hook or deny rule will occasionally fire wrongly.
- "Prefer named exports" has plenty of exceptions, so it stays in `CLAUDE.md`.

## Rules

- Files in `.claude/rules/` with a `paths:` filter load only when Claude works in that part of the codebase.
- The docs' example scopes an API rule to `src/api/**/*.ts`.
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
- `.claude/commands/*.md` files are single-file prompts that use the same mechanism.
- For a workflow with side effects, add `disable-model-invocation: true`, so it only runs when you type the command (for example `/release`).

```markdown
---
name: release
description: Cuts a release by bumping the version, tagging, and publishing.
disable-model-invocation: true
---

1. ...
```

## Permissions

An example `settings.json` from the docs:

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
| `deny` | Blocked |

Scope reminder: in the committed `.claude/settings.json`, deny rules apply right away, while allow rules and hooks wait until each person accepts the folder trust dialog. See [layout.md](./layout.md#settings-scope).

## Hooks

| Hook type | Deterministic? | Use for enforcement? |
| --- | --- | --- |
| `command` | Yes | Yes |
| `http` | Yes | Yes |
| `mcp_tool` | Yes | Yes |
| `prompt` | No, asks another model | No |
| `agent` | No, asks another model | No |

Two patterns from the docs:

- **Blocking edits.** A `PreToolUse` hook that exits with code 2 can block edits under `migrations/`. Pair it with an `Edit(./migrations/**)` deny rule for shell edits.
- **Typecheck gate.** A `Stop` hook runs when Claude tries to finish. Exit code 2 sends Claude back to work.

## Hook examples

A sketch of both patterns. Check field names against the current hooks reference before you commit them.

`.claude/settings.json`:

```json
{
  "permissions": {
    "deny": ["Edit(./migrations/**)"]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/block-migrations.sh" }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/typecheck.sh" }
        ]
      }
    ]
  }
}
```

`.claude/hooks/block-migrations.sh` reads the tool call as JSON on stdin and exits 2 to block it. What it writes to stderr goes back to Claude.

```bash
#!/usr/bin/env bash
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  */migrations/*|migrations/*)
    echo "migrations/ is read-only. Write a new migration with the generator instead." >&2
    exit 2
    ;;
esac
exit 0
```

`.claude/hooks/typecheck.sh` exits 2 while the typecheck fails, which sends Claude back to work. The `stop_hook_active` check stops it from looping forever.

```bash
#!/usr/bin/env bash
input=$(cat)
if [ "$(echo "$input" | jq -r '.stop_hook_active')" = "true" ]; then
  exit 0
fi
if ! out=$(pnpm tsc --noEmit 2>&1); then
  echo "Typecheck failed. Fix these before finishing:" >&2
  echo "$out" >&2
  exit 2
fi
exit 0
```

Make both scripts executable (`chmod +x .claude/hooks/*.sh`).
