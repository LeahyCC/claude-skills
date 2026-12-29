# Mutation testing

Stryker makes a copy of your code, changes one small thing at a time (`<` to `<=`, a condition to `false`, a string to `""`), and runs your tests on each change. Each change is a mutant. If a test fails, the mutant was killed. If everything still passes, it survived, and your tests would miss that bug.

## Contents

- [The code under test](#the-code-under-test)
- [The table comes first](#the-table-comes-first)
- [Set up Stryker](#set-up-stryker)
- [Run it on little](#run-it-on-little)
- [Read the result](#read-the-result)
- [Survivors that are not real](#survivors-that-are-not-real)
- [What to do with a survivor](#what-to-do-with-a-survivor)
- [Incremental runs and CI](#incremental-runs-and-ci)
- [Sources](#sources)

## The code under test

Every number in this skill comes from this module.

```ts file=src/order.ts
export type Status = 'open' | 'paid' | 'shipped' | 'cancelled'

export interface Order {
  readonly total: number
  readonly paid: number
  readonly refunded: number
  readonly status: Status
}

export function openOrder(total: number): Order {
  if (!Number.isInteger(total) || total < 1) throw new RangeError('total must be a positive whole number')
  return { total, paid: 0, refunded: 0, status: 'open' }
}

export function pay(order: Order, amount: number): Order {
  if (order.status !== 'open') throw new Error('order is not open')
  if (!Number.isInteger(amount) || amount < 1) throw new RangeError('amount must be a positive whole number')
  if (order.paid + amount > order.total) throw new RangeError('amount is more than what is owed')
  const paid = order.paid + amount
  return { ...order, paid, status: paid === order.total ? 'paid' : 'open' }
}

export function ship(order: Order): Order {
  if (order.status !== 'paid') throw new Error('only a paid order ships')
  return { ...order, status: 'shipped' }
}

export function cancel(order: Order): Order {
  if (order.status !== 'open' && order.status !== 'paid') throw new Error('order can no longer be cancelled')
  return { ...order, status: 'cancelled' }
}

export function refund(order: Order): Order {
  if (order.status !== 'cancelled') throw new Error('only a cancelled order is refunded')
  if (order.refunded >= order.paid) throw new Error('nothing left to refund')
  return { ...order, refunded: order.paid }
}
```

## The table comes first

These two tests run every line of the module. Line coverage is 100%. Any guard in it can be deleted and they stay green.

```ts file=src/order.happy.test.ts
// WEAK: only values that work, and a loose comparison
import { expect, test } from 'vitest'
import { cancel, openOrder, pay, refund, ship } from './order'

test('pays, then ships', () => {
  const paid = pay(openOrder(3), 3)
  expect(paid.paid).toBe(3)
  expect(ship(paid).status).toBe('shipped')
})

test('refunds a cancelled order', () => {
  const done = refund(cancel(pay(openOrder(3), 2)))
  expect(done.refunded).toBeLessThanOrEqual(done.paid)
})
```

For each guard, list what it must refuse, the limit itself, and each wrong state. Compare whole results with `toEqual`, so a field nobody thought about still counts.

```ts file=src/order.table.test.ts
// STRONG: each guard sees what it must refuse
import { expect, test } from 'vitest'
import { cancel, openOrder, pay, refund, ship, type Order } from './order'

const order = (over: Partial<Order> = {}): Order => ({ ...openOrder(3), ...over })

test.each([0, -1, 0.5, Number.NaN])('refuses a total of %s', (total) => {
  expect(() => openOrder(total)).toThrow(RangeError)
})

test.each([0, -1, 0.5, 4, Number.NaN])('refuses a payment of %s on a total of 3', (amount) => {
  expect(() => pay(order(), amount)).toThrow(RangeError)
})

test('accepts the smallest and the largest payment', () => {
  expect(openOrder(1)).toEqual({ total: 1, paid: 0, refunded: 0, status: 'open' })
  expect(pay(order(), 1)).toEqual(order({ paid: 1 }))
  expect(pay(order({ paid: 1 }), 2)).toEqual(order({ paid: 3, status: 'paid' }))
})

test('each step runs from the right status', () => {
  expect(ship(order({ paid: 3, status: 'paid' })).status).toBe('shipped')
  expect(cancel(order()).status).toBe('cancelled')
  expect(cancel(order({ paid: 3, status: 'paid' })).status).toBe('cancelled')
  expect(refund(order({ paid: 2, status: 'cancelled' }))).toEqual(order({ paid: 2, refunded: 2, status: 'cancelled' }))
})

test('each step is refused from the wrong status', () => {
  expect(() => pay(order({ status: 'cancelled' }), 1)).toThrow('order is not open')
  expect(() => ship(order())).toThrow('only a paid order ships')
  expect(() => cancel(order({ status: 'shipped' }))).toThrow('order can no longer be cancelled')
  expect(() => refund(order({ paid: 2 }))).toThrow('only a cancelled order is refunded')
  expect(() => refund(order({ paid: 2, refunded: 2, status: 'cancelled' }))).toThrow('nothing left to refund')
})
```

The first file catches 43 of 71 planted bugs, the second 68.

## Set up Stryker

```bash
npm i -D @stryker-mutator/core @stryker-mutator/vitest-runner
```

```json file=stryker.config.json
{
  "testRunner": "vitest",
  "mutate": ["src/order.ts"],
  "reporters": ["clear-text", "json", "html"]
}
```

- Name the files in `mutate`. The default is everything under `src` and `lib`, which is slow and mostly noise.
- Add `.stryker-tmp` and `reports` to `.gitignore`. Stryker works in a copy, so your own files are not edited unless you set `inPlace`.
- A run that stops on an error leaves its copy behind, and plain `vitest` then runs the old tests in it. Set Vitest's `exclude` to `[...configDefaults.exclude, '**/.stryker-tmp/**']`, with `configDefaults` from `vitest/config`.
- Your tests must pass first. Stryker does a dry run and stops if any test fails.
- "No tests were executed" usually means Vitest could not follow an import from your tests to the file. Set `"vitest": { "related": false }`.
- To test a server, import the app and start it inside the test. A server in another process never gets the planted bugs, see [below](#survivors-that-are-not-real).
- Another runner: use its plugin (Jest, Mocha, Jasmine, Karma, Tap). With no plugin, `"testRunner": "command"` runs `npm test` for each mutant. It works with anything, but it runs the whole suite every time.

## Run it on little

```bash
npx stryker run                                      # what stryker.config.json names
npx stryker run --mutate src/order.ts:15-21          # only the lines you changed
npx stryker run --testFiles src/order.table.test.ts  # what does this one test file catch?
npx stryker run --concurrency 4                      # leave the machine usable
```

- The line range is `file:start-end`. It does not work together with a `*` pattern.
- By default Stryker uses all CPU cores but one, or all of them on a machine with four or fewer. Set `--concurrency` on a shared machine.

## Read the result

| Status | Means | Do |
| --- | --- | --- |
| Killed | A test failed | Nothing |
| Timeout | The change made the code hang | Counts as caught. Look if there are many |
| Survived | Tests ran it and still passed | Read it, see below |
| NoCoverage | No test ran it | Write a test, or delete the code |
| RuntimeError | The run crashed instead of failing a test | **Not in the score.** Find out why, it often hides a broken test |
| Ignored | You switched it off | Check that the reason still holds |

The first percentage (`total`) counts untested code as missed. The second (`covered`) leaves it out. Quote the first, with the counts: "68 of 71", not "96%".

## Survivors that are not real

Before you write tests for a long list of survivors, rule these out. In each one the test is fine and Stryker still says Survived.

| Cause | Do |
| --- | --- |
| Vitest 5 with Stryker older than 10.1. Tests inside a `describe` are skipped, except for code that runs while the file loads | Update Stryker |
| The test name changes on every run, as with `test.prop` | Fix the seed, see [properties.md](./properties.md#fast-check-under-stryker) |
| `--testFiles`, and the code runs while the file loads, such as a list at the top ([open bug](https://github.com/stryker-mutator/stryker-js/issues/6144)) | Run again without `--testFiles` |
| `--incremental`, and the code runs while the file loads. The old result is kept after you add a test | Add `--force` |
| The test calls a server in another process, where the bug is never switched on | Start the app inside the test. Or let the test command start the server, and use the `command` runner |

If every test is hit by one of the first two, the summary says `Ran 0.00 tests per mutant on average`, or more if some of the code runs while the file loads.

## What to do with a survivor

```text
[Survived] ConditionalExpression
src/order.ts:18:7
-     if (order.paid + amount > order.total) throw new RangeError(...)
+     if (false) throw new RangeError(...)
```

Read it as a sentence: "nobody would notice if an order could be overpaid". Then pick one:

| It is | Example | Do |
| --- | --- | --- |
| A missing test | The guard above | Add the value to the table, and watch the mutant die |
| Code nobody needs | A check an earlier line already made | Delete the code |
| A text nobody promised | `RangeError('')` | Assert the message if a user or a caller reads it. Otherwise leave it and say so |
| No real change | `a < b ? b : a` against `a <= b ? b : a` | It cannot be killed. Ignore that one line, with the reason |

```ts file=src/max.ts
export function max(a: number, b: number): number {
  // Stryker disable next-line EqualityOperator: for equal numbers both branches return the same value
  return a < b ? b : a
}
```

The comment ignores every `EqualityOperator` mutant on that line. Here that also drops `a >= b`, a real bug the tests would catch. Check what went to Ignored.

Do not switch a mutator off for the whole project to raise the score. `StringLiteral` looks like noise because it blanks error messages. It also blanks `'paid'` in `order.status !== 'paid'`, which is a real bug.

There is no right score. A number worth having is one where somebody read every survivor.

## Incremental runs and CI

`npx stryker run --incremental` keeps the last result in `reports/stryker-incremental.json` and re-tests only what changed. It sees changes in the mutated files and the test files, and nothing else. After changing a helper, a dependency, a snapshot or an environment variable, add `--force`.

To fail a build, set `break`. The default is `null`, so a bad score passes CI:

```json
{ "thresholds": { "high": 90, "low": 75, "break": 75 } }
```

Set `break` a little under today's score and raise it as you add tests. Keep it on the files that matter, not the whole repository.

## Sources

- StrykerJS: [configuration](https://stryker-mutator.io/docs/stryker-js/configuration/), [Vitest runner](https://stryker-mutator.io/docs/stryker-js/vitest-runner/), [disable mutants](https://stryker-mutator.io/docs/stryker-js/disable-mutants/), [incremental](https://stryker-mutator.io/docs/stryker-js/incremental/)
- Stryker: [mutant states and metrics](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/), [equivalent mutants](https://stryker-mutator.io/docs/mutation-testing-elements/equivalent-mutants/)
