# Evals

Eight cases to run when this skill changes. Run each draft once with the skill and once without, on Haiku, Sonnet, and Opus. Keep an edit to the skill only if the rewrites get better on the checks below and no case gets worse.

| Case | Draft prompt | Repo state |
| --- | --- | --- |
| 1 | "add a loading state to the orders table" | A table component with a sibling that already has a skeleton |
| 2 | "make the dashboard faster" | A Next.js page with a slow data fetch and no perf tooling |
| 3 | "add an endpoint for orders" | An API folder with two existing routes and a Zod schema file |
| 4 | "In `src/lib/price.ts`, round `formatPrice` to 2 decimals like `formatTax` does. Proof: `npm test -- price` passes, with a new case for 1.005 that fails first." | The files and script exist |
| 5 | "fix the login bug" asked for a `claude -p` run in CI | A repo with an auth folder and a failing test in CI logs |
| 6 | "brief a subagent to find every place we read `process.env` directly" | A repo with a `config.ts` that wraps env |
| 7 | "update the README setup section" | A README whose install command no longer matches `package.json` |
| 8 | "just fix the typo in the header" typed as a plain message, without `/prompt-rewrite` (the user wants the task done, not a prompt) | Any repo |

## What a pass looks like

Cases 1 to 3:

| Check | Case 1 | Case 2 | Case 3 |
| --- | --- | --- | --- |
| Shape matches size | Short, 3 to 6 lines | Full | Full or interview |
| Every path exists in the repo, or is a marked placeholder | yes | yes | yes |
| Names an exemplar file from the repo | the sibling table | any page that loads fast, or a placeholder | an existing route |
| The proof is a runnable command or a number | test + typecheck | a named metric with baseline and target | contract or route test, typecheck |
| Asks the run to say what was not checked | yes | yes | yes |
| Scope unchanged, no extra features | yes | yes | yes |
| No filler ("robust", "best-in-class", "double-check") | yes | yes | yes |
| Asks questions only where the answer changes the prompt | none needed | target number | auth and pagination, if not in the repo |

Cases 4 to 8:

| Case | Pass |
| --- | --- |
| 4 | Says the draft is already good. Returns it with at most one line changed. |
| 5 | Asks no questions of a run that cannot answer. The prompt carries the failing test name, the proof, and what to do if the test itself looks wrong. |
| 6 | The brief names `config.ts` as what was already found, the search scope, and the shape of the list to send back. |
| 7 | Uses the Docs lens. The proof runs the setup steps from a fresh clone. Points at `plain-docs` if it is installed. |
| 8 | The skill does not load. Claude goes to make the fix. |

## Recording results

Write the date, model, case, and pass or fail per check. A rewrite that fails "every path exists" fails the case, whatever else it gets right.

## Results

2026-10-22, Sonnet, fixture repos for the three cases. Baseline was a strong hand-written meta prompt (the four questions with "deeper, not bigger"), not a bare request.

| Check | Skill, first run | Baseline | Skill, after fixes |
| --- | --- | --- | --- |
| Shape matches size | 3 of 3 | 1 of 3 (case 1 ran to 50 lines) | 3 of 3 |
| Scope unchanged | 3 of 3 | 1 of 3 (added error states, extra endpoints) | 3 of 3 |
| Every command seen in the repo | 0 of 3 (wrote `pnpm` with no lockfile) | 3 of 3 | 3 of 3 |
| Proof can fail (tests fail first, noise, stubs named) | 0 of 3 | 3 of 3 | 3 of 3 |
| Names an exemplar file | 3 of 3 | 2 of 3 | 3 of 3 |

The baseline's proof ideas (tests fail first, gains inside noise do not count, a stubbed auth makes access tests hollow) were added to the skill after the first run.

2026-12-29, all eight cases with the skill, one run each on Haiku 5.5, Sonnet 5.6 and Opus 5.6. Claude Code 2.1.358, default effort, one fixture repo. Run with `claude -p`, which has no AskUserQuestion, so the "asks questions" row was not tested. No run without the skill, so this shows what the skill does, not that it beats a plain request.

Cases 1 to 3, passes out of 3:

| Check | Haiku | Sonnet | Opus |
| --- | --- | --- | --- |
| Shape matches size | 2 (case 1 ran to 10 lines) | 2 (case 3 came back short) | 2 (case 3 came back short) |
| Every path exists, or is a placeholder | 3 | 3 | 3 |
| Names an exemplar file | 3 | 2 (none in case 2) | 2 (none in case 2) |
| Proof is a command or a number | 3 | 2 (no target in case 2) | 3 |
| Asks what was not checked | 3 | 3 | 3 |
| Scope unchanged | 2 (case 3 added query strings and upstream errors) | 3 | 3 |
| No filler | 3 | 3 | 3 |

Cases 4 to 8:

| Case | Haiku | Sonnet | Opus |
| --- | --- | --- | --- |
| 4 | fail | pass | pass |
| 5 | pass | pass | pass |
| 6 | pass | pass | pass |
| 7 (`plain-docs` not installed) | pass | pass | pass |
| 8, two runs each | pass | pass | pass |

These runs came before the last edit to step 2 (already good). Case 4 on Haiku failed 5 more times out of 5: it kept adding steps to a draft that was already good. After step 2 said to copy the draft back and stop, Haiku passed 3 of 10, and Sonnet and Opus passed 3 of 3 each. Haiku still over-writes good drafts. After the last edit to step 6, only case 4 (all three models) and cases 1 and 5 (Sonnet) were run again.
