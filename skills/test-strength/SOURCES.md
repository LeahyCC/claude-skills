# Sources

Checked 2026-12-29. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

Versions: StrykerJS 10.3.0 (2026-12-27) with its Vitest runner, fast-check 5.0.1 (2026-12-17), `@fast-check/vitest` 0.6.2, Vitest 5.1.2, TypeScript 7.1.2. StrykerJS needs Node 22 or later, fast-check 22.12 or later.

"Run" means `node reviews/test-strength/checks/check-skill.mjs` builds the project from the pages and checks it on every pull request.

| Claim | Checked against |
| --- | --- |
| Every "caught of 71" count, and 100% line coverage for the happy paths | Run |
| Which bugs the table misses (error texts only) | Run |
| `mutate`, line ranges and no globs with them, `concurrency` default, `inPlace`, `break: null` | [Configuration](https://stryker-mutator.io/docs/stryker-js/configuration/) |
| `testFiles` | Run, and [Configuration](https://stryker-mutator.io/docs/stryker-js/configuration/) |
| `break` works without `high` and `low` | Ran 10.3.0 with only `break`: a low score exits 1. The [configuration page](https://stryker-mutator.io/docs/stryker-js/configuration/) still says "all or nothing" |
| `vitest.related` when Vitest cannot follow an import | [Vitest runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/), and ran with a computed `import()`: no tests with it on, 6 of 6 caught with it off |
| A server in another process never gets the planted bugs, and the `command` runner reaches it | Run. The Vitest runner page suggests `related: false` for API tests. With a separate server that made every mutant survive |
| Vitest 5 needs Stryker 10.1 for tests inside a `describe` | [Issue 6210](https://github.com/stryker-mutator/stryker-js/issues/6210), and ran Vitest 5.1.2 with the table's last three tests in a `describe`: 20 of 71 on Stryker 10.0.0, 68 on 10.1.1. With `pay` and a list at the top of a file, all tests in a `describe`: the 4 changes to the list were caught, the 27 in `pay` survived, 0.13 tests per mutant. With `pay` alone, 0.00 |
| `--testFiles` with code that runs on load gives false survivors | Run, and once by hand on 10.2.0. [Issue 6144](https://github.com/stryker-mutator/stryker-js/issues/6144), open on 2026-12-29 |
| Vitest runs the copies a stopped run leaves in `.stryker-tmp`, and the `exclude` stops it | Ran Vitest 5.1.2: 490 test files with leftovers, 14 with the `exclude`. A failed dry run left its copy, and so did some good runs on Windows. Vitest's default `exclude` is `node_modules` and `.git`. The leading `**/` also covers a package folder when Vitest runs from the root. Stryker still catches 68 of 71 with it on |
| Statuses, timeout counted as detected, runtime errors left out of the score, `total` against `covered` | [Mutant states and metrics](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) |
| `// Stryker disable next-line`, the `max` example, whole-project exclusion as "a shotgun approach" | [Disable mutants](https://stryker-mutator.io/docs/stryker-js/disable-mutants/). That the comment also ignores `a >= b`: run |
| What an incremental run does not see, `--force` | [Incremental](https://stryker-mutator.io/docs/stryker-js/incremental/). Stale survivors in code that runs on load: run. A changed helper: ran once by hand |
| All properties async in version 5, no default import, no `check`, options moved to plugins, Node 22.12, the codemod, the lint rule | [Migration from 4.x to 5.x](https://fast-check.dev/docs/migration-guide/from-4.x-to-5.x/) |
| An unawaited property passes, and a broken one shows as an unhandled rejection beside a green test | Run. The same file on fast-check 4.11.1 fails as it should |
| The reason Stryker gives for it, `Cannot convert object to primitive value` | Seen in the 10.3.0 JSON report. [Issue 6233](https://github.com/stryker-mutator/stryker-js/issues/6233), open on 2026-12-29 |
| `no-floating-promises` catches the unawaited sample | Ran typescript-eslint 8.79.0 on TypeScript 6, alone and as an alias next to 7.1.2, and Oxlint 1.100.0 on TypeScript 7.1.2 with `--type-aware`, and with only [`options.typeAware`](https://oxc.rs/docs/guide/usage/linter/type-aware.html), which works in the root config only. typescript-eslint 8.79.0 accepts TypeScript below 6.1 only |
| `v5/preUpgrade` codemod | Ran `@fast-check/codemod` 0.0.3 on a 4.x file. It replaced the default import, added `async` and `await`, and moved `timeout` to `plugins` |
| Replaying with `seed` and `path`, and `commands` needing `replayPath` too | Ran 1,200 `commands` failures on 5.0.1. With `replayPath` all replayed. Without it, the 466 that were not cut down replayed, and of the 734 that were, 492 stopped with "Unable to replay" and 242 passed. Also [Model-based testing](https://fast-check.dev/docs/guides/model-based-testing/) |
| A random amount rarely lands exactly on a total of up to a million | Ran 200 properties of 100 runs: about 3 hits in 1,000 runs, against 104 with a total up to 10 |
| `@fast-check/vitest` adds a random seed to the test name | Its source, `lib/vitest-fast-check.js` in 0.6.2 |
| `test.prop` catches 0 under Stryker without a fixed seed | Run. It does catch changes to code that runs while the file loads: 4 of 4, run by hand. Neither project's issue tracker had a report on 2026-12-27 (searched "stryker" and "fast-check vitest"). Searched again on 2026-12-29: still none for the seed. [Issue 5714](https://github.com/stryker-mutator/stryker-js/issues/5714), closed, has the same symptom from a second copy of Vitest |
| `STRYKER_MUTATOR_WORKER` | [Parallel workers](https://stryker-mutator.io/docs/stryker-js/parallel-workers/) |
| `commands`, `modelRun`, `asyncModelRun`, `scheduledModelRun`, and not testing the code against a copy of itself | [Model-based testing](https://fast-check.dev/docs/guides/model-based-testing/) |

## Changed on 2026-12-29

Every sample and every count was run again on StrykerJS 10.2.0 and 10.3.0. All counts held. Changed because a run said otherwise:

- `related: false` was given as the fix for tests that call a running server. It hides the problem: every mutant survives.
- "All three values are needed" for `thresholds` was copied from the docs. `break` alone works.
- The `max` example said the comment ignores one mutant that cannot be killed. It also ignores one that can.
- The replay line had no `await`, so a failure would have shown beside a green test.

Added: survivors that are not real, leftovers in `.stryker-tmp`, `replayPath`, and the lint rule on TypeScript 7.

Corrected the same day after a second review: Oxlint has a config option as well as the flag, code that runs on load is still tested in the first two false survivor cases, a `commands` replay without `replayPath` can also pass, and the sample `vitest.config.ts` now has the `exclude`.

## Where the idea came from

[100x-engineer-skill](https://github.com/DeadInternetStudios/100x-engineer-skill/tree/34b7ad3) (MIT, commit 34b7ad3) ships a state checker that tries refused values as well as good ones. Removing the whole-number guard from its example left all its "always true" rules passing. Only the refusal check failed. This skill takes that lesson and the order example's shape. The code, the numbers and the text are our own, and it uses Stryker and fast-check instead of a custom checker.

## Not claimed

- One module of about 40 lines. The ranking of test types may differ on other code.
- Property counts use seed 1. With seeds 1 to 8, `order.random.test.ts` caught 52 to 58 and `order.invariants.test.ts` 28 to 30.
- Stryker was run with Vitest and the `command` runner only. The Jest, Mocha, Jasmine, Karma and Tap runners are named from its docs.
- No model has been tested with this skill yet. The tasks are in `reviews/test-strength/tasks.md`.
