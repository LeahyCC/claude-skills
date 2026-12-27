# Sources

Checked 2026-12-27. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

Versions: StrykerJS 10.2.0 (2026-12-18) with its Vitest runner, fast-check 5.0.1 (2026-12-17), `@fast-check/vitest` 0.6.2, Vitest 5.1.2, TypeScript 7.1.2. StrykerJS needs Node 22 or later, fast-check 22.12 or later.

"Run" means `node reviews/test-strength/checks/check-skill.mjs` builds the project from the pages and checks it on every pull request.

| Claim | Checked against |
| --- | --- |
| Every "caught of 71" count, and 100% line coverage for the happy paths | Run |
| Which bugs the table misses (error texts only) | Run |
| `mutate`, line ranges and no globs with them, `concurrency` default, `inPlace`, `thresholds` and `break: null` | [Configuration](https://stryker-mutator.io/docs/stryker-js/configuration/) |
| `testFiles` | Run, and [Configuration](https://stryker-mutator.io/docs/stryker-js/configuration/) |
| `vitest.related` for tests that do not import the source | [Vitest runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/) |
| Statuses, timeout counted as detected, runtime errors left out of the score, `total` against `covered` | [Mutant states and metrics](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) |
| `// Stryker disable next-line`, the `max` example, whole-project exclusion as "a shotgun approach" | [Disable mutants](https://stryker-mutator.io/docs/stryker-js/disable-mutants/) |
| What an incremental run does not see, `--force` | [Incremental](https://stryker-mutator.io/docs/stryker-js/incremental/) |
| All properties async in version 5, no default import, no `check`, options moved to plugins, Node 22.12, the codemod, the lint rule | [Migration from 4.x to 5.x](https://fast-check.dev/docs/migration-guide/from-4.x-to-5.x/) |
| An unawaited property passes, and a broken one shows as an unhandled rejection beside a green test | Run |
| `@fast-check/vitest` adds a random seed to the test name | Its source, `lib/vitest-fast-check.js` in 0.6.2 |
| `test.prop` catches 0 under Stryker without a fixed seed | Run. Neither project's issue tracker had a report on 2026-12-27 (searched "stryker" and "fast-check vitest") |
| `STRYKER_MUTATOR_WORKER` | [Parallel workers](https://stryker-mutator.io/docs/stryker-js/parallel-workers/) |
| `commands`, `modelRun`, `asyncModelRun`, `scheduledModelRun`, and not testing the code against a copy of itself | [Model-based testing](https://fast-check.dev/docs/guides/model-based-testing/) |

## Where the idea came from

[100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill/tree/34b7ad3) (MIT, commit 34b7ad3) ships a state checker that tries refused values as well as good ones. Removing the whole-number guard from its example left all its "always true" rules passing. Only the refusal check failed. This skill takes that lesson and the order example's shape. The code, the numbers and the text are our own, and it uses Stryker and fast-check instead of a custom checker.

## Not claimed

- One module of about 40 lines. The ranking of test types may differ on other code.
- Property counts use seed 1. Another seed can move them by a few.
- Stryker was run with Vitest only. The Jest, Mocha, Jasmine, Karma and Tap runners are named from its docs.
- No model has been tested with this skill yet. The tasks are in `reviews/test-strength/tasks.md`.
