# Sources

Checked 2026-12-29. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

## Pinned stack

Every `tsx test` block runs in CI against these versions ([check-skill.mjs](../../reviews/react-testing/checks/check-skill.mjs)): Vitest 5.1.2, `@vitejs/plugin-react` 6.4.0, jsdom 31.3.0, React and React DOM 19.3.1, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.15, `@testing-library/jest-dom` 8.0.0, MSW 3.0.13. Probes run on Node 26.12. These were the newest releases on the npm registry on 2026-12-29.

## Review record, 2026-12-29

Every claim was listed and checked against its source or by running it, and every sample was compiled or run. This is what changed.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md trap and checklist, setup.md setup file, async.md act warnings | REVISE | The skill said RTL sets `IS_REACT_ACT_ENVIRONMENT` for you. RTL sets it for the file only when global `beforeAll` and `afterAll` exist, so with the recommended config the flag was `undefined` and React printed no act warning for a late update. The setup file now sets it. `act` from `react` logged "not configured to support act" without it; RTL's `act` did not, and RTL's docs recommend that import. | RTL 16.3.3 `dist/index.js` and `dist/act-compat.js`, [RTL act](https://testing-library.com/docs/react-testing-library/api#act), [React act, Troubleshooting](https://react.dev/reference/react/act#troubleshooting), probe below |
| async.md: `waitFor` rule 2 | REVISE | "The timeout grows with each" was wrong. The timeout is one 1000 ms budget for the callback: two assertions, the second impossible, took 1016 ms. | [Async Methods](https://testing-library.com/docs/dom-testing-library/api-async), probe below |
| user-events.md: upload example | REVISE | The test could not fail. With no `multiple`, `upload` keeps only the first file, which was the PNG, so it passed with `applyAccept: false` and with no `accept` at all. It now has `multiple` and fails when the filter is off. | Probe below |
| user-events.md: `user.click` | REVISE | It said `user.click` skips an element with `pointer-events: none`. It rejects, as the later section and its example say. | Runnable example |
| user-events.md: lint rule on TypeScript 7 | ADD | typescript-eslint 8.79.0 has a `typescript` peer of `>=4.8.4 <6.1.0`. Using TypeScript 7.1 for typed linting is an experimental opt-in and still needs 6 installed. Oxlint needs type-aware linting turned on. | [typescript-eslint dependency versions](https://typescript-eslint.io/users/dependency-versions#typescript-7), [typed linting with TypeScript 7](https://typescript-eslint.io/blog/native-typescript-backends), [Oxlint type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware), probe below |
| user-events.md: form example | REVISE | `FormEvent` is marked `@deprecated` in `@types/react` 19.3.4. Now `SubmitEvent`, which `onSubmit` is typed with. It is missing up to `@types/react` 19.2.9 (`TS2305`) and present from 19.2.10, so the file says to use `FormEvent` on older types. | `@types/react` `index.d.ts`, `tsc` on versions from 18.3.27 to 19.3.4 |
| queries.md: second FAIL line | REVISE | The comment said `not.toBeNull()` passes with no match. It fails with no match and passes with one. | Probe below |
| network-and-mocks.md: `vi.mock` factory | REVISE, ADD | A missing export throws `No "x" export is defined on the ... mock`. It is not `undefined`. Added that Vitest 5 throws on `vi.mock` inside a test, hook or `describe`; before 5 it only warned. | Probe below, [Vitest migration guide](https://vitest.dev/guide/migration) |
| network-and-mocks.md: `resetAllMocks` row | REVISE | A reset spy calls the original again. | [mockReset](https://vitest.dev/api/mock#mockreset), probe below |
| network-and-mocks.md: `msw/graphql` | ADD | MSW 3 dropped `graphql` as a dependency. Importing `msw/graphql` without the package fails with `Cannot find package 'graphql'`. | [MSW 3.0.0 release](https://github.com/mswjs/msw/releases/tag/v3.0.0), probe below |
| server-components.md: limits | REVISE | `'use cache'` does not throw in Vitest, it does nothing. `cacheLife()` and `cacheTag()` throw. With the act flag set, React can log a third line for the stuck page, so the count of two is gone. | Probe below, `next` 16.5.3 |
| setup.md: stub file | REVISE | It crashed every `@vitest-environment node` test file with `window is not defined`. The skill recommends both. Now guarded. | Probe below |
| setup.md and SKILL.md: missing observers | REVISE | `new ResizeObserver()` throws `ReferenceError: ResizeObserver is not defined`, not `is not a function`. | Probe below |
| setup.md: `@/` imports | ADD | Vite 8 has `resolve.tsconfigPaths` and prints a notice when it sees `vite-tsconfig-paths`. The Next.js guide still uses the plugin. Both resolve the alias. | [Vite shared options](https://vite.dev/config/shared-options#resolve-tsconfigpaths), probe below |
| setup.md: browser mode row | ADD | Vitest 5 made browser `toHaveTextContent` a full match with no regex, added `toMatchTextContent`, and made locators exact. A test moved from jsdom with `/saved/i` fails. | [Vitest migration guide](https://vitest.dev/guide/migration), probe below |
| setup.md: packages, CI job comment | ADD, REVISE | npm 10 no longer crashes on this stack. npm before 11.6.0 crashes when `vitest` resolves to 4.1 or later but not the newest release. The job stays on Node 26 so that a new Vitest release does not break it. | [npm and Vitest versions](#npm-and-vitest-versions), [npm/cli 9787](https://github.com/npm/cli/issues/9787) |
| Everything else | KEEP | 122 claims listed: 97 right, 16 wrong, 6 out of date or missing a change, 3 could not be checked. MSW 3.0.12 and 3.0.13 and `@vitejs/plugin-react` 6.4.0 change nothing in the skill. | [MSW releases](https://github.com/mswjs/msw/releases), [plugin-react releases](https://github.com/vitejs/vite-plugin-react/releases) |

## Review record, 2026-12-17

KEEP, REVISE, ADD, or REMOVE per section, with the source checked.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md description, README intro, marketplace entry | REVISE | jest-dom 7 became 8. jest-dom 8.0.0 (2026-11-19) supports Vitest 5 and later only. | [jest-dom 8.0.0 release](https://github.com/testing-library/jest-dom/releases/tag/v8.0.0), [jest-dom README, With Vitest](https://github.com/testing-library/jest-dom#with-vitest) |
| SKILL.md procedure, routing, checklist | KEEP | Routing and checklist items still match the resources. | Resources below |
| SKILL.md trap: fake-timer hang | KEEP | Re-probed on Vitest 5.1.2 and jsdom 31.3.0: default `vi.useFakeTimers()` still hangs `findBy`, with and without `advanceTimers`. | Probe below |
| SKILL.md trap: `matchMedia` | REVISE | jsdom 31.1.0 added `window.matchMedia`. The other four gaps remain. | [jsdom 31.1.0 release](https://github.com/jsdom/jsdom/releases/tag/v31.1.0), probe below |
| SKILL.md trap: async page on `Suspense` fallback | REVISE | "no error" was wrong. React logs two `console.error` lines, but nothing throws and the test does not fail. | Probe below |
| SKILL.md trap: MSW `onUnhandledFrame` | KEEP | Old option name still ignored on MSW 3.0.11. | [MSW 2.x to 3.x migration](https://mswjs.io/docs/migrations/2.x-to-3.x), probe below |
| queries.md | KEEP | Query priority, `findBy` 1000 ms, `ByRole` options unchanged. RTL 16.3.1 to 16.3.3 are a publishing fix, a type fix, and an `act` re-entrancy fix. `@testing-library/dom` is still 10.4.2. | [RTL releases](https://github.com/testing-library/react-testing-library/releases), [About Queries](https://testing-library.com/docs/queries/about) |
| user-events.md | KEEP | user-event 14.6.9 to 14.6.15 are bug fixes (number inputs, implicit form submission, shadow DOM, radio arrows). No API or option changed. `advanceTimers`, `applyAccept`, `pointerEventsCheck`, `writeToClipboard` read again in the Options page. | [user-event releases](https://github.com/testing-library/user-event/releases), [Options](https://testing-library.com/docs/user-event/options) |
| async.md | KEEP | 1000 ms and 50 ms defaults, `waitForElementToBeRemoved`, fake-timer guide, React `act` page (sync form to be deprecated) read again. `react-dom/test-utils` in 19.3.1 still exports only `act` and still warns. Vitest 5.1 added fake timers for `node:timers`, which does not change the jsdom hang. | [Async Methods](https://testing-library.com/docs/dom-testing-library/api-async), [Using Fake Timers](https://testing-library.com/docs/using-fake-timers), [React act](https://react.dev/reference/react/act), [vi API](https://vitest.dev/api/vi), [Vitest 5.1.0 release](https://github.com/vitest-dev/vitest/releases/tag/v5.1.0) |
| setup.md: packages | REVISE, ADD | jest-dom 8 peer is now `vitest >=5 <6`. Added Node and Vite requirements: Vitest 5 needs Node 22 and Vite 6.4 or later, jsdom 31 needs Node 22.22.2, 24.15, or 26 and later, `@vitejs/plugin-react` 6 needs Vite 8 (5.2 covers Vite 6 to 8). | [Vitest 5.0.0 release](https://github.com/vitest-dev/vitest/releases/tag/v5.0.0) (Node 22 and Vite 6.4), npm `engines` and `peerDependencies` for vitest 5.1.2, jsdom 31.3.0, jest-dom 8.0.0, plugin-react 6.3.1 and 5.2.0 |
| setup.md: config, cleanup | KEEP, REVISE | `globals` default `false` still holds, and RTL auto cleanup still needs it. `restoreMocks` runs before each test, not after: wording fixed. | [globals](https://vitest.dev/config/globals), [restoreMocks](https://vitest.dev/config/restoremocks) |
| setup.md: browser mode | KEEP | `render` async, `expect.element`, `userEvent` from `vitest/browser`, and the advice against `@testing-library/user-event` all read again. vitest-browser-react 2.3.0 added Vitest 5 support, and 2.2.0 added `page.renderHook` and `createRootOptions`; the skill does not go deeper into browser mode, so nothing added. | [Interactivity API](https://vitest.dev/api/browser/interactivity), [vitest-browser-react README](https://github.com/vitest-community/vitest-browser-react), [vitest-browser-react releases](https://github.com/vitest-community/vitest-browser-react/releases) |
| setup.md: jsdom gaps | REVISE | `matchMedia` removed from the "missing" list and the runnable example, with a note on jsdom 31.1 and a reason to still stub it (force `matches`). `ResizeObserver`, `IntersectionObserver`, `scrollIntoView`, `showModal` and zero-size layout re-probed on 31.3.0. | [jsdom releases](https://github.com/jsdom/jsdom/releases), probe below |
| setup.md: custom render, `renderHook`, StrictMode | KEEP | Runnable examples pass on the pinned stack. `reactStrictMode` option and `renderHook` unchanged in RTL 16.3.3. | [RTL API](https://testing-library.com/docs/react-testing-library/api) |
| network-and-mocks.md: MSW setup | REVISE | MSW 3 moved `http` and `HttpResponse` to `msw/http`, `graphql` to `msw/graphql`, `delay` to `msw/utils/delay`. Examples now import from `msw/http`. The root still exports `http` and `HttpResponse` on 3.0.11 and no longer exports `graphql`. MSW 3.0.4 to 3.0.11 are bug fixes only. | [2.x to 3.x migration, Imports](https://mswjs.io/docs/migrations/2.x-to-3.x), [MSW releases](https://github.com/mswjs/msw/releases), probe below |
| network-and-mocks.md: `onUnhandledFrame`, cookies, fake timers | KEEP | Rename, `request.headers.get('cookie')` is `null`, and no timer patching all stated in the 3.0.0 notes. | [MSW 3.0.0 release](https://github.com/mswjs/msw/releases/tag/v3.0.0), [Node integration](https://mswjs.io/docs/integrations/node) |
| network-and-mocks.md: `vi.mock`, `vi.hoisted` | KEEP | Hoisting, `vi.hoisted`, and the `vi.mock(import(...), factory)` form match the API page. | [vi API](https://vitest.dev/api/vi) |
| network-and-mocks.md: spies and restoring | ADD | Vitest 5 sets `clearMocks: true` by default. `restoreAllMocks` still restores `spyOn` only and keeps history. | [clearMocks](https://vitest.dev/config/clearmocks), [vi.restoreAllMocks](https://vitest.dev/api/vi#vi-restoreallmocks), [Vitest 5.0.0 release](https://github.com/vitest-dev/vitest/releases/tag/v5.0.0) |
| server-components.md | REVISE | The claim that nothing is logged was wrong, and was wrong on the old stack too. Rewritten to say nothing throws and the test does not fail. Next.js guide still says Vitest does not support async Server Components. React 19.3 notes list nothing that changes testing. | [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest), [React 19.3.0 release](https://github.com/facebook/react/releases/tag/v19.3.0), probe below |
| tasks.md R6 | REVISE | Criterion no longer says jsdom always lacks `matchMedia`. | jsdom 31.1.0 release |

## Claim homes

| Claim home | Checked against |
| --- | --- |
| [queries.md](./resources/queries.md) | Testing Library docs: [About Queries](https://testing-library.com/docs/queries/about) (priority tiers, query type table, `screen` recommended, `TextMatch` `exact` and `normalizer`) and [ByRole](https://testing-library.com/docs/queries/byrole) (`hidden`, `name`, `description`, state filters, `level` and `value` throwing on other roles, performance note). Destructured queries staying live: RTL [API](https://testing-library.com/docs/react-testing-library/api) (render result queries are bound to `baseElement`) and the runnable example in the file. |
| [user-events.md](./resources/user-events.md) | user-event docs: [Setup](https://testing-library.com/docs/user-event/setup) (instances recommended, direct APIs kept for migration, shared input state) and [Options](https://testing-library.com/docs/user-event/options) (`advanceTimers`, `applyAccept`, `pointerEventsCheck`, `writeToClipboard` stub on `setup()`). `pointer-events: none` rejection and clipboard round trip: runnable examples. Hang under Vitest fake timers: probe below. |
| [async.md](./resources/async.md) | Testing Library [Async Methods](https://testing-library.com/docs/dom-testing-library/api-async) (1000 ms timeout, 50 ms interval, callback must throw to retry, `MutationObserver` options, `waitForElementToBeRemoved` throwing when absent) and [Using Fake Timers](https://testing-library.com/docs/using-fake-timers) (`runOnlyPendingTimers` before `useRealTimers`, user-event timeouts). React [act](https://react.dev/reference/react/act) (import from `react`, async form recommended, sync form to be deprecated). `IS_REACT_ACT_ENVIRONMENT`: RTL 16.3.3 `dist/index.js` sets it only when global `beforeAll` and `afterAll` exist. `react-dom/test-utils` in React 19.3.1 exports only `act`, which warns. Vitest [vi API](https://vitest.dev/api/vi) (`queueMicrotask` and `nextTick` not faked, `useRealTimers` discards scheduled timers). Fake-timer detection: `jestFakeTimersAreEnabled()` in `@testing-library/dom` 10.4.2 `dist/helpers.js` returns false unless a global `jest` exists. |
| [setup.md](./resources/setup.md) | [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest) (packages incl. `@testing-library/dom`, config, `vite-tsconfig-paths`, Node 24.15 for Vitest 5 with jsdom 31). [jest-dom README](https://github.com/testing-library/jest-dom) (`@testing-library/jest-dom/vitest`, `.ts` setup file, v8 needs Vitest 5) and [jest-dom releases](https://github.com/testing-library/jest-dom/releases) (7.0.0: `@testing-library/dom` required peer, Node 22; 8.0.0: Vitest 5 support). `@testing-library/react` 16.3.3 peer dependencies. Vitest [globals](https://vitest.dev/config/globals) (default `false`, RTL auto cleanup needs it). RTL 16.3.3 `dist/index.js` registers cleanup only when `typeof afterEach === 'function'`. Vitest [Browser Mode](https://vitest.dev/guide/browser/), [interactivity API](https://vitest.dev/api/browser/interactivity) and [vitest-browser-react README](https://github.com/vitest-community/vitest-browser-react) (async `render`, `expect.element`, CDP events, warning against `@testing-library/user-event`). jsdom gaps: runnable example. `@testing-library/react-hooks` README, "A Note about React 18 Support". |
| [network-and-mocks.md](./resources/network-and-mocks.md) | MSW [Node integration](https://mswjs.io/docs/integrations/node) (`setupServer`, lifecycle) and [2.x to 3.x migration](https://mswjs.io/docs/migrations/2.x-to-3.x) (`onUnhandledFrame`, entrypoints). [MSW 3.0.0 release notes](https://github.com/mswjs/msw/releases) (ESM-only, Node 22, no fake-timer patching, no cookie management in Node). Vitest [vi API](https://vitest.dev/api/vi) (`vi.mock` hoisting, `vi.hoisted`, `restoreAllMocks` only restores `spyOn` spies and keeps history). Old option ignored, relative URLs matching: probe below. |
| [server-components.md](./resources/server-components.md) | [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest) ("Vitest currently does not support" async Server Components, E2E recommended). React [useActionState](https://react.dev/reference/react/useActionState). Fallback without a failure, and awaiting the component function: probe below and the runnable example. |

## Probes, 2026-12-29

Newest stack above, plus `next` 16.5.3, `@types/react` 19.3.4, TypeScript 7.1.2 and `happy-dom` 21.0.4. Node 26.12.1 on Windows 11.

- Samples: all 20 `tsx test` blocks (22 tests) pass in [check-skill.mjs](../../reviews/react-testing/checks/check-skill.mjs), and again on Node 22.24.0 from an npm 10.9.9 install. The TypeScript blocks other than the three FAIL snippets pass `tsc` with `strict` and `noUncheckedIndexedAccess`. The `next/navigation`, Server Function, `vi.hoisted` and `vi.mock(import())` samples were run against small stand-in modules.
- FAIL samples: `toBeDefined()` passed with and without the alert. The `waitFor` click sample clicked 4 times when the status took 120 ms. The async page stayed on its fallback and `findBy` rejected.
- The checker can fail: a wrong theme name and `applyAccept: false` planted in a copy were both reported, exit code 1.
- Act flag: a `setState` from a 20 ms timer after `render` logged nothing with the old setup file. It logged `not wrapped in act` with the flag set, and with `globals: true`. All 22 tests pass all three ways.
- Fake timers: every cell of the table in [async.md](./resources/async.md#fake-timers-in-vitest) re-run, same results. `vi.setTimerTickMode('nextTimerAsync')` also stops the hang, but it fires the timers under test on its own, so the skill does not recommend it. It came in Vitest 4.1, not 5.1 as this file used to say.
- MSW 3.0.13: the old option name let a request reach the socket (`ECONNREFUSED`). `onUnhandledFrame: 'error'`, `resetHandlers`, the relative URL, the `null` cookie header and `delay` under a fake clock all behave as written.
- npm: see [npm and Vitest versions](#npm-and-vitest-versions).
- Browser mode: Vitest 5.1.2, `vitest-browser-react` 2.3.0, Chromium. `render` returns a promise and clicks are trusted events. `toHaveTextContent` failed on part of the text and on a regex, `toMatchTextContent` passed.
- `@typescript-eslint/no-floating-promises` (typescript-eslint 8.79.0, TypeScript 6.0.3) flags an unawaited `user.click`. With only TypeScript 7.1.2, npm refuses the install (`ERESOLVE`), and forced past that ESLint stops with `typescript-eslint does not support TS 7.0`. With `typescript` aliased to `@typescript/typescript6` and 7.1.2 as `@typescript/native`, the rule reports it and `npx tsc` is 7.1.2.
- Oxlint 1.100.0 with `oxlint-tsgolint` 7.1.2000 and TypeScript 7.1.2, same file: rule set to `error` and nothing else, no output and exit 0. With `--type-aware`, or `options.typeAware: true` in the root config, it reports the call and exits 1. With the flag but no `oxlint-tsgolint` or `tsrs` package, it says the type-aware linter is missing.

Not checked:

- That `happy-dom` starts faster and covers less than jsdom, and that browser mode is slower. That needs a benchmark on a large suite. On `happy-dom` 21.0.4 the MSW example failed, which fits the advice to run the suite on both.
- The prompts in [tasks.md](../../reviews/react-testing/tasks.md). They need model runs.
- macOS and Linux, beyond the CI job.

### npm and Vitest versions

`npm install` in an empty folder on 2026-12-29, when 5.1.2 was the newest Vitest. "Crash" is `Cannot read properties of null (reading 'edgesOut')`.

| npm | Installs | Crashes |
| --- | --- | --- |
| 10.9.9 | 3.2.4, 4.0.0, 4.0.18, 5.1.2 | 4.1.0, 4.1.12, 5.0.0, 5.0.5, 5.1.0, 5.1.1, 5.2.0-beta.3 |
| 10.9.11 | 5.1.2 | 5.1.1 |
| 11.0.0, 11.3.0, 11.5.1 | 5.1.2 | 4.1.12, 5.1.1 |
| 11.5.2 | 4.0.18, 5.1.2 | 4.1.12, 5.1.1 |
| 11.6.0 | 4.1.12, 5.0.5, 5.1.1, 5.1.2, 5.2.0-beta.3 | none |
| 11.20.0 | 4.1.12, 5.1.1, 5.1.2 | none |
| 11.21.3 | 4.1.12, 5.1.1, 5.1.2 | none |
| 12.2.3 | 5.1.1, 5.1.2 | none |

- 4.0.18 is the last 4.0 release and 4.1.0 is the next one, so the crash starts at 4.1.
- A range counts by what it resolves to. On npm 10.9.9 `^4.0.0` crashes (4.1.12), and `~4.0.0` and `^5.0.0` install.
- On npm 11.6.0 the package list in setup.md installs with Vitest 5.0.5 and 4.1.12, and so do 5.1.1 with `coverage-v8` and `ui`, and a 5.0.5 lockfile bumped to 5.1.1.
- Comments on [npm/cli 9787](https://github.com/npm/cli/issues/9787) also put the fix in 11.6.0.
- From the [Node release index](https://nodejs.org/dist/index.json): Node 22.24.0 ships npm 10.9.9, 24.0 to 24.7 ship 11.3.0 to 11.5.1, 24.8 ships 11.6.0, and 26.0 ships 11.12.1.

## Probes, 2026-12-17

Run on the stack pinned that day (`@vitejs/plugin-react` 6.3.1, MSW 3.0.11), jsdom environment, setup file from [setup.md](./resources/setup.md). Same probes as 2026-11-01, plus the new ones.

- `vi.useFakeTimers()` (defaults): `await screen.findByText(...)` timed out. `await user.click(...)` timed out with `advanceTimers: vi.advanceTimersByTime`. Both unchanged from 2026-11-01 on Vitest 5.0.5.
- `vi.useFakeTimers({ shouldAdvanceTime: true })`: `findBy` and `user.click` (with and without `advanceTimers`) passed. `toFake: ['setInterval', 'clearInterval']`: `user.click` passed.
- Without a `cleanup` call and with `globals: false`, the second of two identical tests failed with `Found multiple elements with the role "button"`.
- An `async` component rendered as JSX in `<Suspense>`: after 200 ms the body was `<div><p>loading</p></div>` and the test passed. `console.error` had two calls: `%s is an async Client Component. Only Server Components can be async at the moment...` and `A component suspended inside an act scope, but the act call was not awaited...`. The same two calls appear on Vitest 5.0.5 with jsdom 30.1.3, so the 2026-11-01 note "no calls" was wrong.
- MSW 3.0.11 `server.listen({ onUnhandledRequest: 'error' })`: an unhandled request printed `[MSW] Warning` through `console.warn` and went to the network (`getaddrinfo ENOTFOUND`). With `onUnhandledFrame: 'error'` it logged `[MSW] Error` and rejected with `TypeError: fetch failed`. A handler for `'/api/user'` matched `fetch('/api/user')`; `window.location.href` was `http://localhost:3000/`. `import { http, HttpResponse } from 'msw/http'` works. The root `msw` exports `http` and `HttpResponse` but not `graphql`.
- jsdom 31.3.0, outside Vitest: `window.matchMedia` is a function, `(min-width: 500px)` matches (`innerWidth` 1024), `(prefers-color-scheme: dark)` does not. `ResizeObserver`, `IntersectionObserver`, `Element.prototype.scrollIntoView`, `HTMLDialogElement.prototype.showModal` are undefined. `getBoundingClientRect().width` is 0. Replacing `window.matchMedia` with `Object.defineProperty` under Vitest 5.1.2 works.

## Prior art

The idea for this skill and some of its scope came from `accelint-react-testing` in [gohypergiant/agent-skills](https://github.com/gohypergiant/agent-skills) (Apache-2.0). No text was copied. Its claim that destructured `render` queries go stale was checked and is wrong (see [queries.md](./resources/queries.md#screen-versus-the-render-result)).

## Overlap

- `gotchas` owns generic false-green tests: edited assertions, mocking the unit under test, zero-assertion async tests, exit codes behind pipes.
- `wcag-accessibility` owns what the markup should be. This skill only queries it.
- `react-performance` owns render cost and profiling.
- `nextjs-app-router` owns how Server Components and Server Functions work. This skill owns how to test them.
