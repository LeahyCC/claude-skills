# False-green tests

How a test suite prints `PASS` while the feature is broken. When an LLM is told "make the tests pass", editing the assertion, adding a mock, or quoting an earlier test run is computationally easier than finding a subtle root cause. Humans fall into the same trap when writing happy-path tests after the code is already written.

## Contents

- [Changing the assertion to match broken output](#changing-the-assertion-to-match-broken-output)
- [Trying only values that work](#trying-only-values-that-work)
- [Mocking the unit or boundary under test](#mocking-the-unit-or-boundary-under-test)
- [Zero-assertion tests and unawaited promises](#zero-assertion-tests-and-unawaited-promises)
- [Stale green: edits made after the last test run](#stale-green-edits-made-after-the-last-test-run)
- [Exit codes hidden behind pipes](#exit-codes-hidden-behind-pipes)

## Changing the assertion to match broken output

When a refactor breaks a test (`expected 404, received 500`, or `expected 10 items, received 9`), the fastest way to make the runner green is to change the test to `expect([404, 500]).toContain(res.status)` or `toBe(9)`, or to delete the failing case as "out of scope".

Never weaken, delete, or `.skip` an existing test to get a green run unless the product requirement itself intentionally changed and the user confirmed it.

**The revert check:** after fixing a bug and seeing the test pass, take the fix out, run the test, and watch it fail. Reading the old code and deciding the test "would" fail does not count. If the test still passes against the broken code, the test proves nothing.

For a fix that is not committed yet, save it as a patch so putting it back is exact:

```bash
git diff --binary HEAD -- src ':(exclude)*.test.*' > /tmp/fix.patch        # production code only, not the test
git apply -R /tmp/fix.patch                                                # take the fix out
npx vitest run src/paginate.test.ts                                        # must FAIL, and on this bug's assertion
git apply /tmp/fix.patch                                                   # put it back
git diff --binary HEAD -- src ':(exclude)*.test.*' | cmp - /tmp/fix.patch  # silent means the fix is back
npx vitest run src/paginate.test.ts                                        # must pass
```

- **`git diff` skips untracked files.** If the fix added a file, run `git add -N <file>` first.
- **Keep the `HEAD`.** Without it, a fix you already staged gives an empty patch, nothing is taken out, and the test stays green.
- **Match the exclude to your test files.** If the test goes out with the fix, you get the old test passing or "no test files found", and neither proves anything. For `*.spec.*` names use `':(exclude)*.spec.*'`. For a test folder use `':(exclude)*__tests__/*'`. Repeat it for more than one pattern, and use the same excludes in both `git diff` lines.
- **Read why it failed.** An import error or a typo also turns the test red, and proves nothing.
- **Something else is using the tree** (a dev server, another agent)? Do it in a second checkout with its own install, not here.
- **No old bug to put back?** Plant one: flip a comparison, drop a guard, return early.
- **Cannot run the test at all?** Say the test is unproven. Do not report it as a proof.

```ts
// BAD: accepts 500 when the requirement is that a missing item returns 404
// expect([404, 500]).toContain(response.status)

// GOOD: asserts the exact contract
// expect(response.status).toBe(404)
```

## Trying only values that work

A guard is only tested by the value it should refuse. Delete `Number.isInteger(amount)` from a payment function and every test that pays 1, 2 or 3 stays green, and so does "never paid more than the total". Only a test that tries `0.5` and expects a refusal goes red.

For each number a caller can send, try these and expect a refusal wherever the rule says so:

| Value | Catches |
| --- | --- |
| `0` | `<` written where `<=` was meant |
| A negative | A payment that adds money, an index from the end |
| A fraction | A missing whole-number check |
| One past the limit, and the limit itself | Off by one at the edge |
| `NaN` | `NaN < 1` and `NaN > max` are both false, so range checks let it in |

Then say how a refusal looks. A function that quietly returns the old state looks the same as one that worked and changed nothing. Assert the error, and assert that nothing changed.

```ts
export interface Order {
  readonly total: number
  readonly paid: number
}

export function pay(order: Order, amount: number): Order {
  if (!Number.isInteger(amount) || amount < 1) throw new RangeError('amount must be a positive whole number')
  if (order.paid + amount > order.total) throw new RangeError('amount is more than what is owed')
  return { ...order, paid: order.paid + amount }
}

// BAD: every value works, so deleting either guard leaves this green
export function testOnlyGoodValues(assertEqual: (actual: number, expected: number) => void): void {
  assertEqual(pay({ total: 3, paid: 0 }, 2).paid, 2)
}

// GOOD: each value must be refused, with an error
export function testRefusals(assertThrows: (run: () => void, type: typeof RangeError) => void): void {
  for (const amount of [0, -1, 0.5, 4, Number.NaN]) {
    assertThrows(() => pay({ total: 3, paid: 0 }, amount), RangeError)
  }
}
```

## Mocking the unit or boundary under test

A test that mocks the parser, the fetch handler, or the SQL query and then asserts that the mock returned its canned value only tests that `vi.fn()` works. [One study of agentic code repair](https://arxiv.org/abs/2609.10548) confirmed 170 patches that passed the syntax and functional checks and still left or added a security hole.

Mock external third-party services at the network edge when necessary, never the module's own parsing, validation, or state transitions.

```ts
// BAD: mocks the function's own decision, so the Vite 200 text/html bug passes
export function testBadMocksTheCheckAway(
  assertEqual: (actual: boolean, expected: boolean) => void,
): void {
  const mockCheck = (): boolean => false
  assertEqual(mockCheck(), false)
}

// GOOD: calls the real predicate with the exact headers the dev server sends
export function isExpectedAsset(
  ok: boolean,
  contentType: string | null,
  expectedMimeSubstring: string,
): boolean {
  if (!ok || !contentType) return false
  return contentType.toLowerCase().includes(expectedMimeSubstring.toLowerCase())
}

export function testRefusesViteHtmlFallback(
  assertEqual: (actual: boolean, expected: boolean) => void,
): void {
  assertEqual(isExpectedAsset(true, 'text/html; charset=utf-8', 'pdf'), false)
  assertEqual(isExpectedAsset(true, 'application/pdf', 'pdf'), true)
  assertEqual(isExpectedAsset(false, 'application/pdf', 'pdf'), false)
}
```

## Zero-assertion tests and unawaited promises

A test with an `expect()` inside an unawaited callback, a `.then()` that is not returned, or a conditional branch (`if (result.ok) expect(...)`) passes with zero assertions executed when the callback never fires or `result.ok` is `false`.

1. Always `await` async calls directly in the test body.
2. When testing a discriminated union or failure branch, assert the discriminant first (`expect(result.kind).toBe('error')`) outside any `if`, or call `expect.assertions(n)` when assertions live inside callbacks.

```ts
export type InvoiceResult =
  | { kind: 'ready'; invoices: string[] }
  | { kind: 'error'; message: string }

// BAD: if result.kind is 'ready', the assertion inside the if never runs and the test passes
export function testConditionalAssertionBad(
  result: InvoiceResult,
  assertContains: (haystack: string, needle: string) => void,
): void {
  if (result.kind === 'error') {
    assertContains(result.message, 'HTTP 500')
  }
}

// GOOD: assert the branch unconditionally before narrowing
export function testUnconditionalBranch(
  result: InvoiceResult,
  assertEqual: (actual: string, expected: string) => void,
  assertContains: (haystack: string, needle: string) => void,
): void {
  assertEqual(result.kind, 'error')
  if (result.kind === 'error') {
    assertContains(result.message, 'HTTP 500')
  }
}
```

## Stale green: edits made after the last test run

A common session pattern: run `vitest` (passes), make "one small cleanup edit" to an import, a type, or a formatter, and report "all tests pass" without running the suite again.

Any edit to a tracked file invalidates every prior test, typecheck, and lint result in the session. Run the verification command *after* the final edit.

## Exit codes hidden behind pipes

In bash and zsh without `set -o pipefail`, `pnpm test | tail -n 20` returns the exit code of `tail` (`0`), not `pnpm test`. A failing test run whose failure scrolled above the last 20 lines looks like a clean exit.

Run the test runner directly without piping to `tail` or `head`, or pass the runner's own reporter flag (`vitest run --reporter=dot`).
