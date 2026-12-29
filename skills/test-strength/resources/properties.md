# Properties

A property test states a rule once and lets fast-check try many inputs. When one breaks the rule, it shrinks it to a small example. Use it when the inputs are too many for a table and the rule is easy to say.

## Contents

- [Pick the property](#pick-the-property)
- [A worked example](#a-worked-example)
- [Await every assert](#await-every-assert)
- [Let bad values in](#let-bad-values-in)
- [Replay a failure](#replay-a-failure)
- [fast-check under Stryker](#fast-check-under-stryker)
- [Sources](#sources)

## Pick the property

| Shape | Say it as | Fits |
| --- | --- | --- |
| Adds up | The parts equal the whole | Splitting a bill, tax lines, pagination |
| Round trip | Decode what you encoded and get the same thing back | Parsers, serialisers, URL state |
| Once is enough | Doing it twice equals doing it once | Normalising, slugs, deduping, retries |
| Order does not matter | Shuffle the input, same answer | Totals, sets, merging filters |
| Two ways agree | The fast version equals the slow, obvious one | Optimised code, a rewrite |
| Refusal | Every input outside the rule throws | Any guard |

"Does not crash" is a start, but it catches little. If the only property you can think of repeats the implementation, write a table instead.

## A worked example

```ts file=src/split.ts
/** Splits an amount in cents so the shares add up exactly. Earlier shares take the spare cents. */
export function splitCents(total: number, people: number): number[] {
  if (!Number.isSafeInteger(total) || total < 0) throw new RangeError('total must be whole cents')
  if (!Number.isSafeInteger(people) || people < 1) throw new RangeError('people must be 1 or more')
  const base = Math.floor(total / people)
  const spare = total % people
  return Array.from({ length: people }, (_, i) => base + (i < spare ? 1 : 0))
}
```

```ts file=src/split.test.ts
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { splitCents } from './split'

const total = fc.nat({ max: 1_000_000 })
const people = fc.integer({ min: 1, max: 50 })

test('shares add up to the total, and nobody pays more than a cent extra', async () => {
  await fc.assert(
    fc.property(total, people, (cents, count) => {
      const shares = splitCents(cents, count)
      expect(shares).toHaveLength(count)
      expect(shares.reduce((sum, share) => sum + share, 0)).toBe(cents)
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1)
    }),
    // Always tried first. Keep the case that once broke here.
    { examples: [[100, 3]] },
  )
})

test('earlier shares take the spare cents', () => {
  expect(splitCents(100, 3)).toEqual([34, 33, 33])
})

test.each([
  [-1, 2],
  [0.5, 2],
  [Number.NaN, 2],
  [100, 0],
  [100, 1.5],
])('refuses %s cents between %s people', (cents, count) => {
  expect(() => splitCents(cents, count)).toThrow(RangeError)
})
```

The property alone would accept the spare cents going to the last person. The plain example pins who pays. Keep both kinds.

## Await every assert

**Since fast-check 5, every property is async, so `fc.assert` returns a promise.** In version 4 a plain `property` ran at once and threw. The same code on version 5 finishes the test before the property has reported.

```ts file=src/order.unawaited.test.ts
// BAD: the rule is right, but nobody waits for the answer
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { openOrder, pay } from './order'

test('paying the full total marks it paid', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 100 }), (total) => {
      expect(pay(openOrder(total), total).status).toBe('paid')
    }),
  )
})
```

This passes, and it catches 0 of 71 planted bugs. Add `async` and `await` and the same test catches 23.

When the rule breaks, Vitest still marks the test as passed. It then prints an unhandled rejection and fails the run, which is easy to misread. Stryker files those under errors, with the reason `Cannot convert object to primitive value`, so they never reach the score.

- Write `await fc.assert(...)` in an `async` test.
- Turn on [`@typescript-eslint/no-floating-promises`](https://typescript-eslint.io/rules/no-floating-promises/), which the fast-check migration guide recommends. On TypeScript 7, typescript-eslint still needs a TypeScript 6 alias (see the typescript-safety skill). Or use Oxlint with `oxlint-tsgolint` and run `oxlint --type-aware`, or set `options.typeAware` to `true` in the root config. With neither, the rule reports nothing.
- Or use `test.prop` from `@fast-check/vitest`, which waits for you. Read [the Stryker note](#fast-check-under-stryker) first.

Also new in version 5: no default import (`import * as fc from 'fast-check'`), no `fc.check`, Node 22.12 or later, and options such as `timeout` moved into `plugins`. `npx @fast-check/codemod@latest v5/preUpgrade <path>` does part of the move while you are still on version 4. The [migration guide](https://fast-check.dev/docs/migration-guide/from-4.x-to-5.x/) has the order.

## Let bad values in

`fc.integer({ min: 1 })` can never find a missing guard, because it never sends what the guard refuses. Mix the bad values in on purpose, and say what should happen:

```ts file=src/order.amounts.test.ts
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { openOrder, pay } from './order'

const anyAmount = fc.oneof(fc.integer({ min: -5, max: 20 }), fc.constantFrom(0.5, 1.5, Number.NaN, Number.POSITIVE_INFINITY))

test('a payment is taken in full or refused', async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 1, max: 10 }), anyAmount, (total, amount) => {
      const order = openOrder(total)
      const fits = Number.isInteger(amount) && amount > 0 && amount <= total
      if (fits) expect(pay(order, amount).paid).toBe(amount)
      else expect(() => pay(order, amount)).toThrow(RangeError)
    }),
  )
})
```

Keep ranges small when the rule has an edge. With `total` up to a million, a random amount almost never lands exactly on it.

## Replay a failure

fast-check prints a `seed` and a `path`:

```text
Property failed after 3 tests
{ seed: -1228776071, path: "2:0", endOnFailure: true }
Counterexample: [0]
```

Pass both to run that case again: `await fc.assert(property, { seed: -1228776071, path: '2:0' })`. Once it is fixed, move the counterexample into `examples` or the table and remove the seed. A seed left in a normal test means it tries the same values forever.

## fast-check under Stryker

Two things go wrong, and one setup file fixes both.

- **`test.prop` catches almost nothing.** `@fast-check/vitest` adds the seed to the test name, as in `a payment fits (with seed=-197881150)`. The seed is random, so the name differs on every run, Stryker never matches the test again, and every mutant it covers survives, except in code that runs while the file loads. The file below caught 0 of 71 without the setup file.
- **The score wobbles.** Plain `fc.assert` works, but it draws new values for each mutant, so a borderline one is caught in one run and missed in the next.

```ts file=src/order.prop.test.ts
import { fc, test } from '@fast-check/vitest'
import { expect } from 'vitest'
import { openOrder, pay } from './order'

test.prop([fc.integer({ min: 1, max: 100 })])('paying the full total marks it paid', (total) => {
  expect(pay(openOrder(total), total)).toEqual({ total, paid: total, refunded: 0, status: 'paid' })
})
```

Stryker sets `STRYKER_MUTATOR_WORKER` in each of its workers. Fix the seed only there, so normal runs still try new values:

```ts file=test/setup.ts
import * as fc from 'fast-check'

if (process.env.STRYKER_MUTATOR_WORKER !== undefined) {
  fc.configureGlobal({ seed: 1 })
}
```

```ts file=vitest.config.ts
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    setupFiles: ['./test/setup.ts'],
    // Copies that Stryker left behind hold old tests.
    exclude: [...configDefaults.exclude, '**/.stryker-tmp/**'],
  },
})
```

With it, the same file catches 23 of 71, which is fair for one happy path.

## Sources

- fast-check: [migration from 4.x to 5.x](https://fast-check.dev/docs/migration-guide/from-4.x-to-5.x/), [runners](https://fast-check.dev/docs/reference/runners/), [with Vitest](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/)
- StrykerJS: [parallel workers](https://stryker-mutator.io/docs/stryker-js/parallel-workers/) for `STRYKER_MUTATOR_WORKER`
