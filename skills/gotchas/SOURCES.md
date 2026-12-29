# Sources

Checked 2026-12-29. Rows added 2026-12-27 are marked. When a file changes, update its row here. Do not copy rules back into [SKILL.md](./SKILL.md).

| Claim home | Status | Checked against |
| --- | --- | --- |
| [silent-failures.md](./resources/silent-failures.md) | written | MDN `Error.prototype.cause` (ECMAScript 2022). Empirical study of silent failures in agentic patches: Bai et al., "When Passing Tests Hides Vulnerabilities: An Empirical Study of Silent Failures in Agentic Systems", arXiv:2609.10548 (June 2026, 1,030 execution traces across 7 agent frameworks, 170 confirmed silent failures where tests passed). Worked examples from `h2-pdf-viewer` (`DECISIONS.md`, 2026-10-23): `maxShapesPerPage` batch drop in `src/features/perf/bench/stress.ts`, action/tool registry deletion in `src/app/editor-config.ts`, and half-restored IndexedDB persistence under "No persistence: a reload starts over". |
| [state-and-async.md](./resources/state-and-async.md) | written | WHATWG DOM Standard `AbortController` and `AbortSignal`. Node.js `node:async_hooks` (`AsyncLocalStorage`) docs (Node 22/24/26 LTS). Worked examples from `h2-pdf-viewer` (2026-10-23): point-of-no-return commit order in `src/features/pdf/open/open-pdf.ts` and `src/features/perf/ui/use-bench.ts` (`committed`, `lastSource`, `previousTimings`, `forgetStressShapes`), `inFlightOpen === controller` guard in `open-pdf.ts`, and pure record geometry vs live zoom in `DECISIONS.md` ("Pin: the same size on screen at any zoom"). |
| [web-and-runtime.md](./resources/web-and-runtime.md) | written | WHATWG Fetch Standard (`Response.ok`, `BodyInit` multipart boundary extraction for `FormData`). Vite 8 `htmlFallbackMiddleware` and `servePublicMiddleware` (`packages/vite/src/node/server/middlewares/htmlFallback.ts`, checked 2026-10-23): `GET` and `HEAD` requests with `Accept` containing `text/html` or `*/*` rewrite missing public paths to `/index.html` with HTTP 200 and `Content-Type: text/html`. WHATWG URL Standard (RFC 3986 relative resolution). W3C Clipboard API and events editor's draft and WebKit bug 222262 (`ClipboardItem` with a `Promise<Blob>` inside the user gesture). HTML Standard `DedicatedWorkerGlobalScope` (no `window` or `document`). ECMA-262 Date Time String Format (`YYYY-MM-DD` parsed as UTC midnight vs local time) and `Array.prototype.sort` / `Array.prototype.toSorted`. RFC 8259 (JSON) and ECMA-262 `JSON.stringify`. |
| [fresh-clone.md](./resources/fresh-clone.md) | written | Vite Static Asset Handling (`publicDir`). Git documentation on case-insensitive filesystems (`core.ignoreCase`). pnpm strict `node_modules` resolution docs. Worked examples from `h2-pdf-viewer` (2026-10-23): gitignored `public/stress/` sets (`scripts/make-stress-pdfs.ts` and `src/features/perf/ui/use-bench.ts`), `lefthook` postinstall vs `prepare` in unpacked archives (`DECISIONS.md` "Hooks and CI"), and Node `engines` range `^22.18.0 \|\| ^24.0.0 \|\| >=26.0.0` (`DECISIONS.md` "Node: 22.18 or later"). |
| [false-green-tests.md](./resources/false-green-tests.md) | written | Vitest 5 `expect.assertions` and async test docs. GNU Bash Reference Manual section 3.2.3 Pipelines (`pipefail` off by default; pipeline exit status is the last command). Bai et al., arXiv:2609.10548 (June 2026) on test-passing patches with omitted or inadequate controls. Tambon et al., "Bugs in large language models generated code: an empirical study", *Empirical Software Engineering* (2025, DOI 10.1007/s10664-025-10614-4). |

## Review record, 2026-12-17

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| web-and-runtime.md: `fetch` 200 HTML stand-in | REVISE | Vite 8.4.4 `htmlFallbackMiddleware` still rewrites `GET` and `HEAD` with an empty, `*/*` or `text/html` `Accept`, but only when `appType` is `'spa'` (the default). Said so. | [htmlFallback.ts](https://github.com/vitejs/vite/blob/main/packages/vite/src/node/server/middlewares/htmlFallback.ts), [Vite releases](https://github.com/vitejs/vite/releases) |
| web-and-runtime.md: `Response.ok`, `FormData` boundary | KEEP | Anchors `dom-response-ok` and `concept-bodyinit-extract` still exist. | [Fetch Standard](https://fetch.spec.whatwg.org/) |
| web-and-runtime.md: Safari clipboard | KEEP | `ClipboardItem` still accepts a `Promise` of a `Blob` or string. WebKit bug 222262 still titled "write() does not work after await". | [MDN ClipboardItem](https://developer.mozilla.org/en-US/docs/Web/API/ClipboardItem/ClipboardItem), [WebKit 222262](https://bugs.webkit.org/show_bug.cgi?id=222262) |
| web-and-runtime.md: `Date`, `sort`, `toSorted`, `JSON.stringify`, `URL`, workers | KEEP | Section 21.4.1.32 Date Time String Format is still that number. No behaviour changed. | [ECMA-262](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date-time-string-format) |
| fresh-clone.md: `engines` range | KEEP | Node 22, 24 and 26 are all LTS lines (22.24.0, 24.24.0, 26.15.1 on 2026-12-09 to 12-17). Type stripping without a flag from 22.18 still holds. | [Node releases](https://github.com/nodejs/node/releases) |
| state-and-async.md: `AbortSignal`, `AsyncLocalStorage` | KEEP | APIs unchanged. | [Node async_context](https://nodejs.org/api/async_context.html), [MDN AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) |
| false-green-tests.md: the revert check (2026-12-27) | REVISE | It allowed "mentally trace" in place of running the test. Now a run is required, with commands. The patch, reverse and restore steps were run on a scratch repo. | [git apply](https://git-scm.com/docs/git-apply), [git diff](https://git-scm.com/docs/git-diff) |
| false-green-tests.md: trying only values that work (2026-12-27) | ADD | Removing the whole-number guard from the order example in 100x-engineer-skill left all three invariants passing. Only the check that tries refused values failed, on `pay(0.5)`. Run locally on that commit. | [property-checker.mjs](https://github.com/DeadInternetStudios/100x-engineer-skill/blob/34b7ad3/skills/100x/assets/property-checker.mjs), [issue 26](https://github.com/DeadInternetStudios/100x-engineer-skill/issues/26), [Number.isInteger](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-number.isinteger) |
| silent-failures.md, false-green-tests.md, SKILL.md, README.md | KEEP | No version or API claims to change. Counts (5 resources) match. | Resources above |

## Review record, 2026-12-29

Every sample was run, not only type-checked. The rest of the skill held up.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| web-and-runtime.md: dev-server stand-in | REVISE | Webpack Dev Server and Next.js do not act like Vite. Webpack answers 404 for a path with a dot unless `disableDotRule` is on. A Next.js catch-all rewrite ignores `Accept`, so an `Accept` header alone is not a check. | Run. [connect-history-api-fallback](https://github.com/bripkens/connect-history-api-fallback), [htmlFallback.ts at 8.4.6](https://github.com/vitejs/vite/blob/v8.4.6/packages/vite/src/node/server/middlewares/htmlFallback.ts) |
| web-and-runtime.md: Safari clipboard | REVISE | WebKit moved from "processing a user gesture" to transient activation (5 seconds) on 2026-07-01. Tag 7624.1.16 (Safari 26.4) has the old check, 7624.4.5 (26.6) and 7625.1.29 (27) the new one. The 26.5 tags disagree with each other, so 26.5 is not named. | [WebKit commit](https://github.com/WebKit/WebKit/commit/73645abad2), [Safari 26.6 notes](https://developer.apple.com/documentation/safari-release-notes/safari-26_6-release-notes) |
| web-and-runtime.md: `copyPng` sample | REVISE | When the render failed, WebKit rejected the write with `NotAllowedError` and the sample passed that on, so a render bug looked like a permission problem. | Run in WebKit 26.6 |
| web-and-runtime.md: pdf.js in a worker | REVISE | In 6.5.438 `getDocument()` throws, it does not quietly turn `useWorkerFetch` off. A string `url` throws `window is not defined` first, even with `useWorkerFetch: true`, because `getUrlProp` reads `window.location`. A `URL` object or bytes get past that. The default canvas and filter factories fail even with `OffscreenCanvas` there. | Run, and `build/pdf.mjs` in the package |
| web-and-runtime.md: dates | REVISE | `parseCalendarDate('2026-02-31')` returned March 3. Slash-separated strings are not in ECMA-262. Added `Temporal.PlainDate`. | Run. [Date.parse](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date.parse), [Temporal support data](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Temporal/PlainDate.json) |
| web-and-runtime.md: `fetch` rejections, `BigInt` message, opening line | REVISE | An abort rejects too. The quoted message is V8's. Not every item on the page is specified behaviour. | Run. [MDN fetch](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch) |
| fresh-clone.md: `prepare` hooks | REVISE | Husky 9 exits 0 without `.git`. It fails under `--omit=dev`, because `prepare` still runs. So does lefthook when `.git` is there, so the guard now checks for the tool too. "Let the package's own postinstall handle it" now leaves no hooks: npm 12 and pnpm 10 block dependency install scripts. Both only warn. pnpm 11 and later exit 1. | Run. [npm 12.0.0](https://github.com/npm/cli/releases/tag/v12.0.0), [pnpm 10.0.0](https://github.com/pnpm/pnpm/releases/tag/v10.0.0), [npm scripts](https://docs.npmjs.com/cli/v12/using-npm/scripts) |
| fresh-clone.md: `engines` | REVISE | pnpm 11 reads only auth and registry settings from `.npmrc`, so `engine-strict=true` there does nothing. | Run. [pnpm 11.0.0](https://github.com/pnpm/pnpm/releases/tag/v11.0.0) |
| false-green-tests.md: the revert check | REVISE | With the fix staged, plain `git diff` gives an empty patch and the test stays green. Now `git diff HEAD`. The `src` path also took a test in `src/` out with the fix, so the old test passed or no test was found. Now tests are excluded. | Run. [pathspec exclude](https://git-scm.com/docs/gitglossary#Documentation/gitglossary.txt-exclude) |
| false-green-tests.md: the study | REVISE | The paper confirms 170 security failures that passed the checks. It does not say how often this happens (its sampling was targeted) or that untested boundaries were the cause. | [arXiv:2609.10548](https://arxiv.org/abs/2609.10548), methods section |
| silent-failures.md: shortcuts | REVISE | Radix menus have no shortcut registry, and ProseMirror binds its keymap apart from its menu. | [prosemirror-example-setup](https://github.com/ProseMirror/prosemirror-example-setup/blob/master/src/index.ts), Radix source |
| silent-failures.md: batch caps | REVISE | DynamoDB can leave any item unprocessed, not only the tail. tldraw drops the batch and returns the editor, not `undefined`. | [BatchWriteItem](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_BatchWriteItem.html), tldraw 5.7.0 run |
| state-and-async.md: module scope | REVISE | Default Lambda runs one request at a time per environment, so the leak there is into the next request. | [Lambda Managed Instances](https://docs.aws.amazon.com/lambda/latest/dg/lambda-managed-instances.html) |

### What was run

- **All 20 samples** on TypeScript 7.1.2, 7.0.2 and 6.0.3. The 19 with code in them were also executed on Node 26.12.1 or in a browser, BAD half and GOOD half. A planted failure turned the harness red.
- **Missing files:** Vite 8.4.6 (dev, preview, and `appType: 'mpa'`), webpack-dev-server 6.4.1, Next.js 16.5.3. `GET` and `HEAD`.
- **Browsers:** clipboard, dates, `sort` and `JSON.stringify` in Chromium 153, Firefox 155 and Playwright's WebKit 26.6. pdfjs-dist 6.5.438 in a worker. tldraw 5.7.0 in Chromium: `F` and `Ctrl+U` still fired with the toolbar hidden and stopped once the registry entries were deleted. A 10 shape batch over the cap added none and threw nothing.
- **Installs, in Linux on Node 22.23.5:** npm 12.2.3, pnpm 12.31.0, husky 9.1.7, lefthook 2.3.3, with and without `.git`. Phantom imports with npm, pnpm, Yarn 1 and Yarn 4.
- **Type stripping without a flag:** fails on Node 22.17.1 and 23.5.0, works on 22.18.0, 24.0.0 and 26.0.0.
- **Case-only rename:** made on Windows, where git kept the old name, then failed on Linux.
- **Tests:** the zero-assertion cases pass in Vitest 5.1.2 and Jest 30.5.2. Removing either guard from `pay` leaves the good-values test green and turns the refusal test red. Pipe exit codes in bash and zsh.
- **The revert check**, with the commands copied out of the file and Vitest 5.1.2: a new untracked test, a new staged test, an edited test, a staged fix, a fix that adds a file, a half-staged fix, a monorepo package, and a test path with spaces. `__tests__` and `*.spec.*` with the excludes the text gives. An earlier run on this date used a test that was already committed, so it missed the staged and edited test cases. CRLF files pass too.
- **The hook guard:** `npm ci` with and without `.git` and `--omit=dev`, in a worktree, and with pnpm. The full installs with `.git` wrote the hook. With `.git` but no `git` program, `lefthook install` still fails. Blocked scripts on pnpm 10.30.0, 11.0.0 and 12.31.0.

### Not checked

- Safari itself. The clipboard dates come from WebKit source tags and Playwright's WebKit build.
- A case-only rename on macOS.
- A live DynamoDB call. The batch rules come from the AWS docs.
- An editor reload that restores records without their bytes. Only the sample was run.
- The prompts in `reviews/gotchas/tasks.md` against a model.

## Platform and spec facts used

- `fetch()` resolves on HTTP 4xx and 5xx; network failures and aborts reject. [WHATWG Fetch](https://fetch.spec.whatwg.org/#fetch-method).
- Vite's SPA fallback rewrites `GET` and `HEAD` for missing paths to `/index.html` (`200 OK`, `Content-Type: text/html`) whenever `Accept` is empty, `*/*`, or includes `text/html`. [Vite htmlFallback.ts](https://github.com/vitejs/vite/blob/main/packages/vite/src/node/server/middlewares/htmlFallback.ts).
- Setting `Content-Type: multipart/form-data` manually on a `fetch` with a `FormData` body omits the generated `boundary` parameter required by RFC 7578. [WHATWG Fetch BodyInit](https://fetch.spec.whatwg.org/#concept-bodyinit-extract).
- Date-only ISO strings (`YYYY-MM-DD`) are interpreted as UTC, whereas date-time strings without a timezone offset are interpreted as local time. [ECMA-262 21.4.1.32](https://tc39.es/ecma262/#sec-date-time-string-format).
- `Array.prototype.sort()` with no comparator sorts by UTF-16 code units in place; `Array.prototype.toSorted()` copies first. [MDN Array.prototype.sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- `navigator.clipboard.write()` needs a recent click. Safari up to 26.4 checked for the user gesture itself, so an `await` could lose it. The 26.6 source checks transient activation, which lasts 5 seconds. Passing a `Promise` inside `new ClipboardItem(...)` works in both. [W3C Clipboard API](https://w3c.github.io/clipboard-apis/#write-content-to-the-clipboard), [WebKit bug 222262](https://bugs.webkit.org/show_bug.cgi?id=222262).

## Overlap

- `typescript-safety` owns compiler flags (`noUncheckedIndexedAccess`), type narrowing, branded types, and `unknown` at data edges.
- `spa-performance` owns main-thread frame budgets, `OffscreenCanvas`, `content-visibility`, and image-decode flicker.
- `api-security` owns OWASP authorization, SSRF, rate limiting, and schema validation.
- `gotchas` owns cross-cutting runtime, async-state, environment, and test-validity traps where the types and syntax are already clean.
