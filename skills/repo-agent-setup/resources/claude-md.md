# CLAUDE.md

Every line in `CLAUDE.md` takes a little of Claude's attention on every task. Include only what Claude cannot work out from the code.

## Include

| Kind | Example |
| --- | --- |
| Commands | The exact test, typecheck, and lint commands, and how to run a single test file |
| Misleading code | An old pattern that must not be copied, or a directory that looks unused but is not |
| Decisions not in the repo | The error helper the team settled on, how deploys work, what needs a migration review |
| Repeat corrections | Anything you have had to correct twice |
| Worktree setup | The install command to run in a new worktree (see [subagents-and-automation.md](./subagents-and-automation.md)) |

## Skip

- Architecture and file layout. Claude reads the repo itself.
- Procedures that only matter sometimes, such as releases. Put those in a skill, which loads only when needed.
- Instructions for one part of the code. Put those in a rule with a `paths:` filter (see [enforcement.md](./enforcement.md)).
- Rules with zero exceptions. CLAUDE.md is guidance Claude may decide does not apply. Use a hook or deny rule instead.

## Tone

- No ALL CAPS and no "IMPORTANT".
- Current models follow plainly worded lines. Heavy emphasis makes Claude over-apply the rule.

FAIL:

```markdown
IMPORTANT: ALWAYS use the shared error helper. NEVER throw raw errors.
```

PASS:

```markdown
Wrap thrown errors with `toAppError()` from `src/lib/errors.ts`. Older files throw raw `Error`; do not copy them.
```

## Start and size

1. Run `/init` to generate a first version.
2. Mostly remove lines from it.
3. Stay under 200 lines.

## Example shape

A sketch of the sections a short `CLAUDE.md` tends to need. Replace every placeholder with what the repo really uses.

```markdown
# <project>

## Commands
- Test: `<test command>`
- One test file: `<single-file test command>`
- Typecheck: `<typecheck command>`
- Lint: `<lint command>`

## Watch out
- `<old directory>` is a legacy pattern. Do not copy it.
- `<directory that looks unused>` is loaded at runtime by `<thing>`.

## Decisions
- Errors: `<the agreed helper>`.
- Deploys: `<how they happen>`.
- Changes under `<path>` need a migration review.
```

## Multi-tool setups

- If your team uses several coding agents, `AGENTS.md` is the shared standard, and 24+ agents read it.
- `CLAUDE.md` adds `@path` imports and a four-scope hierarchy.
- One suggested pattern: a shared `AGENTS.md`, plus a lean `CLAUDE.md` under 100 lines that mostly points to `docs/` files.
