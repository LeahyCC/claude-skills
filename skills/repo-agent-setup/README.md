# repo-agent-setup

Sets up or audits a repo for Claude Code. Keeps `CLAUDE.md` short, puts each instruction in the right file, enforces hard rules with hooks or deny rules, and adds subagents only when they earn their cost.

## Install

```bash
npx skills add LeahyCC/claude-skills@repo-agent-setup
```

Or inside Claude Code:

```text
/plugin install repo-agent-setup --marketplace LeahyCC/claude-skills
```

## What it does

Ask it to set up Claude Code in a repo, trim a `CLAUDE.md`, or review an existing `.claude/` folder. It works from one rule: start small. A plain first prompt in a fresh session usually does the right thing with no setup.

For each instruction it asks one question: are there exceptions? If yes, it is guidance (`CLAUDE.md`, a rule, or a skill). If no, it is enforcement (a hook or a deny rule).

Version 0.1.0.

## Coverage

| Resource | Topics |
| --- | --- |
| [layout.md](./resources/layout.md) | The recommended tree, which file for what, project vs. global, personal files, `AGENTS.md`, settings scope |
| [claude-md.md](./resources/claude-md.md) | What to include and skip, tone, `/init` then prune, the 200 line limit, an example shape, `AGENTS.md` for multi-tool teams |
| [enforcement.md](./resources/enforcement.md) | Path-scoped rules, skills and `disable-model-invocation`, permissions with an example `settings.json`, hook types, two hook examples |
| [subagents-and-automation.md](./resources/subagents-and-automation.md) | When subagents are worth it, read-only reviewers, `/goal`, `claude -p` and its flags, `.worktreeinclude`, `/clear` |

4 resource files.

## What's different

| Typical setup | This skill |
| --- | --- |
| Long `CLAUDE.md` that tours the architecture | Under 200 lines, only what Claude cannot work out from the code |
| "IMPORTANT: ALWAYS..." | Plain lines, because emphasis makes Claude over-apply a rule |
| Hard rules written as prose | Hooks or deny rules, kept to a small set |
| Subagents for everything | Subagents for parallel work, noisy output, or independent review |

Sources are in [SOURCES.md](./SOURCES.md).

## License

[MIT](../../LICENSE)
