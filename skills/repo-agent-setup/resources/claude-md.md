# CLAUDE.md and AGENTS.md

Every line in `CLAUDE.md` takes a little of Claude's attention on every task. Include only what Claude cannot work out from the code. The same rules apply to `AGENTS.md`; for how the two files fit together, see [multi-tool.md](./multi-tool.md).

Test each line with two questions: could Claude find this by reading the code, and would it go and look? If both are yes, cut it.

## Include

| Kind | Example |
| --- | --- |
| Commands | The exact test, typecheck, and lint commands, and how to run a single test file |
| Misleading code | An old pattern that must not be copied, or a directory that looks unused but is not |
| Decisions not in the repo | The error helper the team settled on, how deploys work, what needs a migration review |
| Repeat corrections | Anything you have had to correct twice |
| Worktree setup | The install command to run in a new worktree (see [subagents-and-automation.md](./subagents-and-automation.md)) |
| Where to look | A few pointers, not a tour: "Auth flow: `docs/auth.md`. Payment states: `src/billing/states.ts`" |

## Skip

- Architecture and file layout tours. Claude reads the repo itself. A short "where to look" list of pointers is fine; a paragraph per folder is not.
- Procedures that only matter sometimes, such as releases. Put those in a skill, which loads only when needed.
- Instructions for one part of the code. Put those in a rule with a `paths:` filter (see [enforcement.md](./enforcement.md)).
- Rules with zero exceptions. `CLAUDE.md` is guidance Claude may decide does not apply. Use a hook or deny rule instead.
- Anything a linter, a type, or a test could catch. Fix it there (see [the ladder](./enforcement.md#before-you-add-a-rule)).
- Copies of other docs. Point to the file. `@path` imports load the whole file into context every session, so they save no space.

## Tone

- No ALL CAPS and no "IMPORTANT".
- Current models follow plainly worded lines. Heavy emphasis makes Claude over-apply the rule.
- Say what to do, not only what not to do.

FAIL:

```markdown
IMPORTANT: ALWAYS use the shared error helper. NEVER throw raw errors.
```

PASS:

```markdown
Wrap thrown errors with `toAppError()` from `src/lib/errors.ts`. Older files throw raw `Error`; do not copy them.
```

## Start and size

| The repo has | Start with |
| --- | --- |
| No docs, no other agent files | `/init`, then mostly remove lines |
| A README, docs, or another tool's rules | A near-empty file: the commands, plus lines added as Claude gets things wrong |

- Generated files tend to repeat what the code already says. A study of context files (Gloaguen et al., 2026) found they raised cost by over 20% on average and did not generally raise success, whether a model or a developer wrote them. Repo overviews did not help.
- `CLAUDE_CODE_NEW_INIT=1` makes `/init` ask what to set up (CLAUDE.md, skills, hooks) and show a proposal before writing anything.
- Block-level HTML comments (`<!-- maintainer notes -->`) are stripped before the file reaches Claude, so notes for people cost no context. Comments inside code blocks stay.
- Stay under 200 lines. That is a ceiling, not a target: HumanLayer keeps its root file under 60.
- Grow it from failures. When Claude gets something wrong twice, add one line. When the cause is fixed in code, remove the line.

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
- `<old directory>` is a legacy pattern. Do not copy it; use `<current pattern>`.
- `<directory that looks unused>` is loaded at runtime by `<thing>`.

## Decisions
- Errors: `<the agreed helper>`.
- Deploys: `<how they happen>`.
- Changes under `<path>` need a migration review.

## Where to look
- `<topic>`: `<file or doc>`
```

## Check that it loaded and still holds

- `/context all` in a new session lists every instruction file that loaded, under **Memory files**.
- `/memory` opens them for editing.
- `/doctor` suggests cuts for lines Claude can work out from the code.
- `/doctor prompt-audit` flags lines written for older models, references to files that no longer exist, and files that contradict each other. It proposes edits and changes nothing until you say so. Needs v2.1.283 or later.
