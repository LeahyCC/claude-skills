# Steps and states

Orders, bookings, subscriptions and approvals break in the order things happen: a refund before a cancel, a second payment after shipping. A table covers the cases you thought of. For the rest, describe each step once and let the test try every combination.

## Contents

- [Write the spec, not a copy of the code](#write-the-spec-not-a-copy-of-the-code)
- [Visit every state](#visit-every-state)
- [Random steps for bigger orders](#random-steps-for-bigger-orders)
- [Rules that always hold are not enough](#rules-that-always-hold-are-not-enough)
- [What a pass means](#what-a-pass-means)
- [Sources](#sources)

## Write the spec, not a copy of the code

For each step, say what should come out: the fields that change, or `'refused'`. Write it from the product rules, before reading the function. If you paste the function's own conditions, both can be wrong together.

```ts file=src/order.steps.ts
import { cancel, pay, refund, ship, type Order } from './order'

export interface Step {
  readonly name: string
  readonly run: (order: Order) => Order
  /** What the product rules say: the fields that change, or a refusal. */
  readonly expected: (order: Order) => Partial<Order> | 'refused'
}

export const payStep = (amount: number): Step => ({
  name: `pay ${amount}`,
  run: (order) => pay(order, amount),
  expected: ({ status, total, paid }) => {
    const owed = total - paid
    const isWholeAndPositive = amount > 0 && amount % 1 === 0
    if (status !== 'open' || !isWholeAndPositive || amount > owed) return 'refused'
    return amount === owed ? { paid: total, status: 'paid' } : { paid: paid + amount }
  },
})

export const otherSteps: readonly Step[] = [
  { name: 'ship', run: ship, expected: ({ status }) => (status === 'paid' ? { status: 'shipped' } : 'refused') },
  {
    name: 'cancel',
    run: cancel,
    expected: ({ status }) => (['open', 'paid'].includes(status) ? { status: 'cancelled' } : 'refused'),
  },
  {
    name: 'refund',
    run: refund,
    expected: ({ status, paid, refunded }) =>
      status === 'cancelled' && paid > 0 && refunded === 0 ? { refunded: paid } : 'refused',
  },
]

/** Runs a step and returns the new order, or 'refused' when it throws. */
export function attempt(step: Step, order: Order): Order | 'refused' {
  try {
    return step.run(order)
  } catch {
    return 'refused'
  }
}

export function wanted(step: Step, order: Order): Order | 'refused' {
  const change = step.expected(order)
  return change === 'refused' ? change : { ...order, ...change }
}
```

`attempt` treats any error as a refusal, so a crash looks like one too. The table in [mutation-testing.md](./mutation-testing.md#the-table-comes-first) checks which error it is.

## Visit every state

Start from a new order and take every step from every order you reach, until nothing new turns up. A total of 3 is enough to hold "nothing paid", "partly paid" and "fully paid". No library needed.

```ts file=src/order.walk.test.ts
import { expect, test } from 'vitest'
import { openOrder } from './order'
import { attempt, otherSteps, payStep, wanted } from './order.steps'

const MAX_STATES = 1_000
const steps = [...[-1, 0, 0.5, 1, 2, 3, 4, Number.NaN].map(payStep), ...otherSteps]

test('every step from every reachable order does what the rules say', () => {
  const start = openOrder(3)
  const seen = new Map([[JSON.stringify(start), start]])

  // A Map can grow while it is being looped over, and new entries are visited too.
  for (const order of seen.values()) {
    for (const step of steps) {
      const got = attempt(step, order)
      expect(got, `${step.name} from ${JSON.stringify(order)}`).toEqual(wanted(step, order))
      if (got !== 'refused') seen.set(JSON.stringify(got), got)
    }
    if (seen.size > MAX_STATES) throw new Error(`more than ${MAX_STATES} states, make the model smaller`)
  }

  // If this number changes, a state appeared or went missing. Find out which.
  expect(seen.size).toBe(12)
})
```

- **Include the values that must be refused** in `steps`. They are what tests the guards.
- **Keep the limit.** One missing guard can open an endless set of states, and the test should fail, not hang.
- **Pin the count.** A test that visits one state passes too.

It catches 59 of 71. The rest are error texts and the guard in `openOrder`, which runs before the walk starts. The table covers that guard.

## Random steps for bigger orders

When there are too many states to visit, take random steps with fast-check and the same spec. When it fails, fast-check cuts the list of steps down to the few that matter.

```ts file=src/order.random.test.ts
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { openOrder } from './order'
import { attempt, otherSteps, payStep, wanted } from './order.steps'

const amount = fc.oneof(fc.integer({ min: -1, max: 12 }), fc.constantFrom(0.5, Number.NaN))
const step = fc.oneof(amount.map(payStep), fc.constantFrom(...otherSteps))

test('any list of steps does what the rules say', async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 1, max: 10 }), fc.array(step), (total, steps) => {
      let order = openOrder(total)
      for (const next of steps) {
        const got = attempt(next, order)
        expect(got, `${next.name} from ${JSON.stringify(order)}`).toEqual(wanted(next, order))
        if (got !== 'refused') order = got
      }
    }),
  )
})
```

If the system under test holds its own state (a class, a store, a database), use fast-check's `commands` with `modelRun` or `asyncModelRun`. `scheduledModelRun` also shuffles the order in which async work finishes, which helps find races. To replay a `commands` failure, also pass the printed `replayPath`: `fc.commands(all, { replayPath: 'AP:C' })`. With only `seed` and `path`, a failure that was cut down stops with "Unable to replay", or passes as if it were fixed.

## Rules that always hold are not enough

This is the test most people write first. It takes the same kind of random steps and checks rules that are true of every order. Each rule is right, and it catches 29 of 71, fewer than two happy-path tests.

```ts file=src/order.invariants.test.ts
// WEAK alone: a step that is wrongly allowed, or wrongly refused, breaks none of these
import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { openOrder } from './order'
import { attempt, otherSteps, payStep } from './order.steps'

const amount = fc.oneof(fc.integer({ min: -1, max: 12 }), fc.constantFrom(0.5, Number.NaN))
const step = fc.oneof(amount.map(payStep), fc.constantFrom(...otherSteps))

test('money stays in bounds', async () => {
  await fc.assert(
    fc.property(fc.integer({ min: 1, max: 10 }), fc.array(step), (total, steps) => {
      let order = openOrder(total)
      for (const next of steps) {
        const got = attempt(next, order)
        if (got !== 'refused') order = got
        expect(order.refunded).toBeGreaterThanOrEqual(0)
        expect(order.refunded).toBeLessThanOrEqual(order.paid)
        expect(order.paid).toBeLessThanOrEqual(order.total)
        if (order.status === 'shipped') expect(order.paid).toBe(order.total)
        if (order.refunded > 0) expect(order.status).toBe('cancelled')
      }
    }),
  )
})
```

If `cancel` refuses every order, no money goes out of bounds, so the test passes. Rules like these are still worth having on top of the spec, for things no single step promises, such as "money in equals money out" across several modules.

## What a pass means

| Test | You may say | You may not say |
| --- | --- | --- |
| Every state visited | "Holds for every order with a total of 3, for these steps and values" | "The order module is correct" |
| Stopped at the limit | "No problem in the first 1,000 states" | "Every state was checked" |
| Random steps | "No problem in 100 random runs" | "Proved" |

None of them cover what the model leaves out: two requests at once, the clock, the network, the database. List those in the report.

## Sources

- fast-check: [model-based testing](https://fast-check.dev/docs/guides/model-based-testing/)
- Visiting every state of a small model is explicit-state model checking, the method behind [TLA+ and TLC](https://lamport.azurewebsites.net/tla/tla.html). Use a real model checker when several actors act at once.
