# test-strength

Finds out whether your tests would catch a real bug. It plants small bugs in the code that matters, shows which ones no test notices, and closes those gaps with the cheapest test that works.

For JavaScript and TypeScript logic such as money, limits, permissions and order status. Component tests stay in [react-testing](../react-testing/). Spotting loosened assertions in a diff stays in [gotchas](../gotchas/).

## Install

```bash
npx skills add LeahyCC/claude-skills@test-strength
```

Or inside Claude Code:

```text
/plugin install test-strength --marketplace LeahyCC/claude-skills
```

## What it does

The same 71 planted bugs in one small order module:

```
two happy-path tests, 100% line coverage   43 caught
a table of bad values and wrong states     68 caught
```

It starts with that table, runs [Stryker](https://stryker-mutator.io/) on one file, and has the agent read every bug that got through. Property tests with [fast-check](https://fast-check.dev/) and a walk through every state come in only when a table runs out.

Version 0.1.0. 3 resource files.

## Coverage

| Resource | Topics |
| --- | --- |
| [mutation-testing.md](./resources/mutation-testing.md) | Table tests, Stryker with Vitest, running one file or a few lines, statuses and the two scores, survivors that are not real, what to do with a survivor, equivalent mutants, incremental runs, failing a build |
| [properties.md](./resources/properties.md) | Six kinds of property, fast-check 5 and `await`, inputs that include bad values, replaying a failure, fixing the seed under Stryker |
| [steps.md](./resources/steps.md) | A spec per step, visiting every state without a library, random steps, why "always true" rules miss bugs, what a pass proves |

## What's different

| Typical advice | This skill |
| --- | --- |
| "Aim for 90% coverage" | 100% line coverage still missed 28 of 71 bugs. Check what must be refused. |
| "Write property tests for invariants" | On their own they caught 29 of 71. Check each step's result and each refusal too. |
| "Get the mutation score to 80%" | Read every survivor and give a reason for the ones you leave. |
| "Use `@fast-check/vitest`" | Under Stryker it catches almost nothing until the seed is fixed. The setup file is included. |

It is one small module, not a benchmark. CI builds the project from these pages and runs it again, so the numbers and the code cannot drift apart.

Checked sources are in [SOURCES.md](./SOURCES.md).

## License

[MIT](../../LICENSE)
