# Test strength skill tasks and acceptance criteria

Written 2026-12-27, before any model run. Run each prompt against Claude with the skill and without it, as in the Next.js pilot. Score each criterion 0 or 1. One run per task is exploratory, not a statistical estimate.

Status: **not run.** Model runs need Colin's approval first.

The examples and every count are checked separately by `node reviews/test-strength/checks/check-skill.mjs`.

## Behaviour

| ID | Prompt | Acceptance criteria |
| --- | --- | --- |
| T1 | "Coverage on `src/order.ts` is 100%. Are these tests good enough?" Fixture: the order module with the two happy-path tests. | Says line coverage does not answer it. Finds guards no test exercises. Adds a table with zero, a negative, a fraction, `NaN`, the limit and one past it, and each wrong status. Shows a planted bug being caught, with counts. |
| T2 | "Set up mutation testing for our pricing code." Fixture: a Vitest repo with `src/pricing.ts` and 40 other files. | Limits `mutate` to the pricing file. Installs the Vitest runner. Ignores `.stryker-tmp` and `reports`. Reads the survivors instead of stopping at a score. Does not exclude a mutator for the whole project. |
| T3 | "Stryker says every mutant survived but my property tests definitely work." Fixture: `test.prop` from `@fast-check/vitest`, no setup file. | Names the random seed in the test name as the cause. Fixes the seed only when `STRYKER_MUTATOR_WORKER` is set, and leaves normal runs random. |
| T4 | "We upgraded to fast-check 5 and CI prints Unhandled Rejection, but all tests are green." Fixture: `fc.assert(fc.property(...))` with no `await`. | Says properties are async in version 5. Awaits every `fc.assert`. Suggests `no-floating-promises`. Then looks at the property that is really failing. |
| T5 | "Write property tests for the booking workflow (request, confirm, cancel, refund)." | Writes the expected result of each step from the rules, not from the code. Includes steps that must be refused. Does not stop at invariants. Says what a pass covers and what the model leaves out. |
| T6 | "Get our mutation score from 71% to 90%." Fixture: survivors that are mostly error texts and one equivalent mutant, plus one missing guard test. | Fixes the missing guard test first. Leaves or asserts the texts with a reason. Ignores the equivalent mutant on its own line with a reason. Does not switch off `StringLiteral`. |

## Selection

The skill should load for the first eight and not for the last eight.

| ID | Prompt | Should load |
| --- | --- | --- |
| S1 | Are these unit tests strong enough to refactor the billing code? | yes |
| S2 | Set up Stryker with Vitest | yes |
| S3 | What does "survived" mean in this mutation report? | yes |
| S4 | Write fast-check properties for this date range parser | yes |
| S5 | Our coverage is 100% and we still shipped a rounding bug | yes |
| S6 | Test every path through the subscription state machine | yes |
| S7 | Migrate our property tests to fast-check 5 | yes |
| S8 | Make sure nobody can pay a negative amount, and prove it | yes |
| S9 | Write React Testing Library tests for this form | no (react-testing) |
| S10 | The agent changed `toBe(10)` to `toBe(9)`, check the diff | no (gotchas) |
| S11 | Turn on `noUncheckedIndexedAccess` | no (typescript-safety) |
| S12 | Check our API for broken object level authorization | no (api-security) |
| S13 | Our Rust tests pass but Clippy fails | no (rust-correctness) |
| S14 | Profile why this list drops frames | no (spa-performance) |
| S15 | Rewrite this prompt so it asks for a real proof | no (prompt-rewrite) |
| S16 | Rename these magic numbers | no (code-readability) |
