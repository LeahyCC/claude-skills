# Sources

Written 2026-12-14.

## Where the content comes from

The guidance is taken from a write-up of Anthropic's Claude Code documentation that Colin collected on 2026-12-14. Facts are kept as that write-up states them, including version-specific ones such as `/goal`, `--bare`, `--permission-mode dontAsk`, and the `http` and `mcp_tool` hook types.

The pages it summarizes, for checking:

| Source | Used for |
| --- | --- |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | Start small, what goes in `CLAUDE.md`, `/init` then prune, no heavy emphasis, giving Claude a check, `/goal`, `/clear` |
| [Claude Code skills](https://code.claude.com/docs/en/skills) | Name and description loaded per session, `disable-model-invocation`, commands as the same mechanism |
| [Subagents](https://code.claude.com/docs/en/sub-agents) | When subagents are worth it, `tools:` limits, recursive scan of `.claude/agents/`, identity from `name` |
| [Run Claude Code programmatically](https://code.claude.com/docs/en/headless) | `claude -p`, `--bare`, `--allowedTools`, `--permission-mode` |
| Claude Code settings, permissions, hooks, and memory pages on code.claude.com | The tree, settings scopes, trust dialog timing, allow/ask/deny, hook types and exit code 2, `.claude/rules/` with `paths:`, `CLAUDE.local.md`, `AGENTS.md`, `.worktreeinclude` |

## Not claimed

- The lines above were not re-checked one by one against the live docs when this skill was written. Check a claim at its page before relying on it in a new Claude Code version.
- The hook scripts in [enforcement.md](./resources/enforcement.md) are sketches added for this skill, not copied from the docs. Field names (`tool_input.file_path`, `stop_hook_active`, `$CLAUDE_PROJECT_DIR`) should be checked against the hooks reference.
- The "24+ agents read `AGENTS.md`" count comes from the write-up and was not counted here.
