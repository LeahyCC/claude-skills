# Scoped follow-up, 2026-10-21

Checked on 2026-10-21 (Pacific/Honolulu). This follows #9, not a fresh certification of the whole skill. Entry/resource filenames and discovery frontmatter are preserved. Older review dates elsewhere do not imply that every claim was checked today. Current live docs identify React 19.3 and Next 16.4.2; inspect installed versions/configs before using newer APIs.

| Section | KEEP | REVISE | ADD | REMOVE | Source scope |
| --- | --- | --- | --- | --- | --- |
| Entry / Compiler decisions | Measurement and focused routing | Incremental optional adoption, preserve existing manual memoization | Version/config preflight and identity-contract caveat | Fictional official optimization hierarchy and blanket remove/don't-add rules | React intro/adoption |
| Compiler resource | Existing setup and gradual rollout | Contradictory replacement table and new-code recommendation | Coverage/behavior/performance check | Unsourced Meta percentages and universal superiority claim | React intro/adoption |
| Assets: images/fonts | Space reservation, sizes, helpers | Next16 loading hints; actual font network/CLS tradeoffs | Explicit version gate and constrained example | First-index priority, guaranteed zero shift, wildcard CDN default | Next Image/Font |
| Assets: scripts/video/preload | Delayed noncritical loading | Worker/router restrictions and client event timing | Typed load-video example, native controls | Arbitrary polyfill CDN recommendation, play-before-mount call, invalid metadata link object | Next Script/Metadata; React state snapshot |

| Canonical source | Applicable version/config | Upstream date | Checked sections |
| --- | --- | --- | --- |
| [React Compiler introduction](https://react.dev/learn/react-compiler/introduction) | React Compiler; live React19.3 docs, actual compiler coverage required | unknown | Manual memoization migration and supported scope |
| [Incremental adoption](https://react.dev/learn/react-compiler/incremental-adoption) | Existing projects adopting Compiler | unknown | Gradual rollout, opt-in/out, behavior/performance measurement |
| [Image](https://nextjs.org/docs/app/api-reference/components/image) | Next16 preload/deprecation; earlier versions require their API | 2026-09-28 | Sizes/dimensions, preload/loading/fetchPriority, version history |
| [Font](https://nextjs.org/docs/app/api-reference/components/font) | Next/font in supported Next apps | 2026-09-24 | Google/local loading, display, class/variable use |
| [Script](https://nextjs.org/docs/app/api-reference/components/script) | Next16.4.2; App vs Pages and experimental worker distinction | 2026-08-21 | Strategies, placement, worker and event restrictions |
| [Metadata resource hints](https://nextjs.org/docs/app/api-reference/functions/generate-metadata#resource-hints) | App Metadata API; Next16.4.2 live docs | 2026-08-19 | other metadata vs link/resource hint APIs |
| [State as a snapshot](https://react.dev/learn/state-as-a-snapshot) | React state updates | unknown | Setting state schedules rendering rather than mounting a ref synchronously |

Actually checked date for every row: 2026-10-21. Source page dates are upstream fields, not our review date. No broad React17/18 compatibility or compiler/build-configuration revalidation is claimed. Existing performance/resource overlap with Next.js and SEO remains intentional; no sibling files removed. Recheck affected rows on framework upgrades, observed failures or before relying on guidance older than three months in an active project. Age alone does not make guidance wrong.

Validation: unchanged discovery name/description/metadata, frontmatter, links and whitespace checks. Typed changed asset examples checked against local Next16.4.2/React19.2.0; local media/script files and Google build networking are integration prerequisites, not exercised services. No additional Claude evaluation or measured speedup is claimed for this follow-up.

## One PDF canvas, 2026-10-23

| Claim home | Checked against |
| --- | --- |
| [rendering.md](./resources/rendering.md), per-asset update under a large tree | `DECISIONS.md` entry "A bitmap swap keeps the old picture until the new one is decoded". `measurements/2026-10-23-markup/200-pages-10k-profile-before.txt` (`propagateParentContextChanges`, 2450 ms of a 22 s sample) and `200-pages-10k-shapes.txt` (56 fps and 60 dropped, then 59 and 5). Old `page-shape.tsx` at `2761494^` was `useValue` plus `useState`. |
| [profiling.md](./resources/profiling.md), dev build in the profile | Same profile file. The printed symbols are `exports.jsxDEV`, and `now` and `run` with no source location. |

## Rendering, effects, hydration and API fixes, 2026-11-01

Checked on 2026-11-01. Each row was read on that date. "unknown" means the page shows no upstream date. A React Compiler note was added only where the page itself mentions the compiler (useCallback). The other pages do not, so their rules carry no compiler note.

| Claim home | Canonical source | Upstream date | Checked |
| --- | --- | --- | --- |
| [rendering.md](./resources/rendering.md), declare components at the top level | [Your First Component](https://react.dev/learn/your-first-component), [Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state) | unknown | Nested definitions are a new type each render, state below resets, declare at top level |
| [rendering.md](./resources/rendering.md), async transitions and ordering | [useTransition](https://react.dev/reference/react/useTransition) | unknown | Updates after `await` need another `startTransition`; no order guarantee; ongoing transitions batched; `useActionState` and form actions handle ordering |
| [rendering.md](./resources/rendering.md), Activity | [Activity](https://react.dev/reference/react/Activity), [React 19.2 release](https://react.dev/blog/2025/10/01/react-19-2) | 2025-10-01 (release post) | `display: none`, state and DOM kept, Effects cleaned up, low-priority re-render, pre-render via Suspense data only, media keeps playing |
| [rendering.md](./resources/rendering.md), useCallback cases and compiler note | [useCallback](https://react.dev/reference/react/useCallback) | unknown | memo child, Effect or Hook dependency, custom Hook return; compiler reduces the need |
| [rendering.md](./resources/rendering.md), lazy useState and updaters | [useState](https://react.dev/reference/react/useState) | unknown | Initializer called once, twice in Strict Mode dev; updater queue; updater not required |
| [rendering.md](./resources/rendering.md), narrow effect dependencies | [Removing Effect Dependencies](https://react.dev/learn/removing-effect-dependencies), [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore), [MediaQueryList change event](https://developer.mozilla.org/en-US/docs/Web/API/MediaQueryList/change_event) | unknown | Objects and functions as dependencies, read primitives; snapshot must be stable; new `subscribe` re-subscribes. The matchMedia hook is our composition of these documented APIs, not a react.dev example |
| [rendering.md](./resources/rendering.md), useEffectEvent | [useEffectEvent](https://react.dev/reference/react/useEffectEvent), [React 19.2 release](https://react.dev/blog/2025/10/01/react-19-2) | 2025-10-01 (release post) | Unstable identity, not a dependency, call only from Effects, never pass on, upgrade the lint plugin |
| [rendering.md](./resources/rendering.md), app-wide init | [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect#initializing-the-application) | unknown | Runs twice in development; module flag; module top level with `typeof window` |
| [server-components.md](./resources/server-components.md), hydration mismatch | [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), [React 19 release](https://react.dev/blog/2024/12/05/react-19) | 2024-12-05 (release post) | Slowdown at best, wrong handlers at worst; text not patched; tree regenerated on the client; two-pass cost; `suppressHydrationWarning` one level. The exact extent of the client re-render is not documented, so the resource says so |
| [server-components.md](./resources/server-components.md), [data-and-lists.md](./resources/data-and-lists.md), Promise `params` and `searchParams` | [page.js](https://nextjs.org/docs/app/api-reference/file-conventions/page) | 2026-06-09 | Promise since v15.0.0-RC; await in Server Components, `use` in Client Components |
| [data-and-lists.md](./resources/data-and-lists.md), react-window 2 | [react-window README](https://github.com/bvaughn/react-window), npm 2.5.3 type declarations | unknown | `List`, `rowComponent`, `rowCount`, `rowHeight`, `rowProps`, `RowComponentProps`, `ariaAttributes`, height via `style` |
| [bundle.md](./resources/bundle.md), `dynamic()` at top level | [Lazy loading, Pages Router](https://nextjs.org/docs/pages/guides/lazy-loading), [Lazy loading, App Router](https://nextjs.org/docs/app/guides/lazy-loading) | 2025-04-24, 2026-03-10 | Must be at module top level for preloading; `ssr: false` only in Client Components |
| [web-vitals.md](./resources/web-vitals.md), hero image and next/font | [Image](https://nextjs.org/docs/app/api-reference/components/image), [Font](https://nextjs.org/docs/app/api-reference/components/font) | 2026-09-28, 2026-09-24 | `priority` deprecated in v16 for `preload`; prefer eager or high fetch priority; `adjustFontFallback` reduces CLS; default `display: swap`. The Font page intro says "no layout shift", but its option docs say "reduce", so the resource says reduce |

## Full review, 2026-12-17

Checked on 2026-12-17 against React 19.3.1, babel-plugin-react-compiler 1.0.0, eslint-plugin-react-hooks 7.1.1, `@vitejs/plugin-react` 6.3.1, Next.js 16.5.3, web-vitals 6.2.3 and react-window 2.5.6. Every section of every file was read. Package claims were read from the published npm tarballs (README, type declarations, preset source). The `use(browser())` and web-vitals `Metric` examples were type-checked against React 19.3.1, `@types/react-dom` and web-vitals 6.2.3, and `react-dom` 19.3.1 exports `browser` at runtime.

| File, section | Decision | Change | Source |
| --- | --- | --- | --- |
| SKILL.md, frontmatter | REVISE | Description moved into a folded `>` block, same text | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| SKILL.md, decision matrix, hydration row | ADD | `use(browser())` as a client-only option on React 19.3 | [browser](https://react.dev/reference/react-dom/browser) |
| SKILL.md, other sections | KEEP | Thresholds and routing still match | [Web Vitals](https://web.dev/articles/vitals) |
| react-compiler.md, Status | REVISE | React 17 and 18 need `target: '17'` or `'18'` plus `react-compiler-runtime`. ADD: Next.js 16.4 experimental Rust compiler | [target](https://react.dev/reference/react-compiler/target), [Next.js 16.4](https://nextjs.org/blog/next-16-4) |
| react-compiler.md, Setup: Next.js | KEEP | `reactCompiler` top level since 16.0.0, `compilationMode: 'annotation'` | [reactCompiler](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler) |
| react-compiler.md, Setup: Vite | REVISE | Add `@babel/core` to the install. ADD: `target` on the preset, and the experimental `compiler: true` Rust option | [Installation](https://react.dev/learn/react-compiler/installation), `@vitejs/plugin-react` 6.3.1 README |
| react-compiler.md, ESLint | REVISE | Use `recommended`. It holds all 14 compiler rules. `recommended-latest` only adds `void-use-memo` in 7.1.1. The old text said the rules were only in `recommended-latest` | eslint-plugin-react-hooks 7.1.1 README and preset source, [React Compiler v1.0](https://react.dev/blog/2025/10/07/react-compiler-1) |
| react-compiler.md, What it replaces, Rules of React, opting out, migration, verify | KEEP (migration step 1 now names `recommended`) | Existing memoization can stay; new code relies on the compiler | [Introduction](https://react.dev/learn/react-compiler/introduction), [Incremental adoption](https://react.dev/learn/react-compiler/incremental-adoption) |
| profiling.md, Profiler | REVISE | `onRender` signature and phases correct. Removed "send to analytics in production" (profiling is off in production builds by default) and "remove it" for equal durations | [Profiler](https://react.dev/reference/react/Profiler) |
| profiling.md, web-vitals reporter | REVISE | Hook lives in its own `'use client'` file rendered from the layout. `npm install web-vitals` is not needed for the Next.js hook. Metric list (no FID) and thresholds KEEP | [useReportWebVitals](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals), [FCP](https://web.dev/articles/fcp), [TTFB](https://web.dev/articles/ttfb) |
| profiling.md, bundle analysis | REVISE | 16.1 named it `next experimental-analyze`, now an alias of `next analyze`. ADD `next build --analyze` (16.5) and the planned webpack removal in Next.js 17 | [next CLI](https://nextjs.org/docs/app/api-reference/cli/next), `packages/next/src/bin/next.ts` at v16.5.3, [Next.js 16.5](https://nextjs.org/blog/next-16-5), [Deprecating webpack](https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack) |
| profiling.md, Chrome panel, console.time, CI test | KEEP | No version-bound claims | n/a |
| bundle.md, Diagnosis | REVISE | Same analyzer changes. `next analyze export` since 16.4 KEEP | [Package bundling](https://nextjs.org/docs/app/guides/package-bundling) |
| bundle.md, tree shaking | KEEP | Default `optimizePackageImports` list still has lucide-react, date-fns, lodash-es and the heroicons paths; still under `experimental` | [optimizePackageImports](https://nextjs.org/docs/app/api-reference/config/next-config-js/optimizePackageImports) |
| bundle.md, measuring | REVISE | "parsed" is minified size, not download size | webpack-bundle-analyzer README |
| bundle.md, Script loading | REVISE | `worker` needs `experimental.nextScriptWorkers` and works only in `pages/` | [Script](https://nextjs.org/docs/app/api-reference/components/script) |
| bundle.md, dynamic imports | KEEP | Top-level rule unchanged. `preload()` on `next/dynamic` is canary only, not added | [Lazy loading](https://nextjs.org/docs/app/guides/lazy-loading) |
| web-vitals.md, LCP elements | REVISE | Add SVG `<image>`; `<video>` uses the earlier of poster load or first frame; `<svg>` itself is not a candidate | [LCP](https://web.dev/articles/lcp) |
| web-vitals.md, hero image | REVISE | `preload` can pair with `fetchPriority="high"` (Next forwards it to the hint); never with `loading` | [Image](https://nextjs.org/docs/app/api-reference/components/image) |
| web-vitals.md, measuring in production | REVISE | Example used `Metric` without importing it. ADD `onFID` removed in 5.0, soft navigations in 6 | web-vitals 6.2.3 types, [CHANGELOG](https://github.com/GoogleChrome/web-vitals/blob/main/CHANGELOG.md) |
| web-vitals.md, INP, CLS, thresholds | KEEP | 200 ms, 0.1, largest burst, 75th percentile | [INP](https://web.dev/articles/inp), [CLS](https://web.dev/articles/cls) |
| assets.md, images | REVISE | Same `preload` and `fetchPriority` change. `priority` deprecated in 16.0 KEEP | [Image](https://nextjs.org/docs/app/api-reference/components/image) |
| assets.md, fonts, scripts, video, preload | KEEP | Worker still Pages only, `afterInteractive` default | [Font](https://nextjs.org/docs/app/api-reference/components/font), [Script](https://nextjs.org/docs/app/api-reference/components/script) |
| server-components.md, hydration | ADD | `use(browser())` from `react-dom` on 19.3: Suspense fallback on the server, needs a boundary, Client Components only | [browser](https://react.dev/reference/react-dom/browser), [React 19.3](https://react.dev/blog/2026/09/09/react-19-3) |
| server-components.md, other sections | KEEP | Promise `params` since 15 | [page.js](https://nextjs.org/docs/app/api-reference/file-conventions/page) |
| rendering.md, useTransition | ADD | 19.3 renders unrelated Transitions independently. The docs' batching caveat, `await` rule and text-input rule are unchanged | [useTransition](https://react.dev/reference/react/useTransition), [React 19.3](https://react.dev/blog/2026/09/09/react-19-3) |
| rendering.md, useDeferredValue, Activity, useEffectEvent, other sections | KEEP | `memo` still required for deferred children. Activity and useEffectEvent are stable since 19.2; 19.3 only fixed bugs | [useDeferredValue](https://react.dev/reference/react/useDeferredValue), [Activity](https://react.dev/reference/react/Activity), [useEffectEvent](https://react.dev/reference/react/useEffectEvent) |
| data-and-lists.md, react-window | REVISE | Version checked is now 2.5.6; same API names | react-window 2.5.6 type declarations |
| data-and-lists.md, other sections | KEEP | No version-bound claims beyond `searchParams` | [page.js](https://nextjs.org/docs/app/api-reference/file-conventions/page) |
| README.md | REVISE | Dead Next.js "optimizing" link (308 to getting started) replaced; coverage rows updated. Resource count unchanged at 8 | n/a |
| reviews/react-performance/tasks.md, F2 | REVISE | Criterion no longer forbids `preload` with `fetchPriority` | [Image](https://nextjs.org/docs/app/api-reference/components/image) |

Not added, outside this skill's scope: `<ViewTransition>` and Fragment refs (stable in 19.3), Cache Components, Next.js 16.5.2 image optimizer security fixes.

## Samples run, 2026-12-29

Checked on 2026-12-29 against React 19.3.1, `@types/react` 19.3.4, Next.js 16.5.3, babel-plugin-react-compiler 1.0.0, eslint-plugin-react-hooks 7.1.1, `@vitejs/plugin-react` 6.4.0, Vite 8.4.6, web-vitals 6.2.3, react-window 2.5.7 and react-virtuoso 4.18.28. This replaces the 2026-10-21 type check on Next 16.4.2 and React 19.2.0. Earlier passes read the samples. This one ran them.

| File, section | Was | Now | Source or run |
| --- | --- | --- | --- |
| react-compiler.md, ESLint and migration step 1 | "A reported component is skipped" | True for `immutability`, `refs`, `globals`, `set-state-in-render`, `use-memo`, `preserve-manual-memoization`, `unsupported-syntax` and `incompatible-library`. Components that break `set-state-in-effect`, `static-components`, `purity` or `error-boundaries` still compile | Ran both packages on one case per rule. Those four checks default to `false` in the plugin source and are on in the lint plugin's options. [react.dev](https://react.dev/reference/eslint-plugin-react-hooks) says reported components are always skipped, so the page and the 1.0.0 package disagree |
| react-compiler.md, BAD sort sample | "compiler can't optimize" `items.sort()` | It compiles, and lint reports nothing | Same run. [Debugging](https://react.dev/learn/react-compiler/debugging) says some violations go undetected |
| react-compiler.md, Status | Rust compiler flag added in Next.js 16.4 | 16.3 | [turbopackRustReactCompiler](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackRustReactCompiler), built on 16.3.8 |
| react-compiler.md, Setup: Vite | `compiler: true` dated to 6.3, no install named | 6.1, needs `oxc-transform-react`. Version 6 ignores the inline `babel` option silently | [Changelog](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/CHANGELOG.md), built each setup |
| bundle.md, Server Component sample | The move to the server dropped the sanitize step | `sanitize-html` on the server, with `img`, `del` and `language-*` classes allowed. Its defaults drop them without an error | [marked README](https://github.com/markedjs/marked#readme) says it does not sanitize. The [sanitize-html README](https://github.com/apostrophecms/sanitize-html#readme) says `img` is off by default. Output is below |
| bundle.md and profiling.md, analyzers | `next analyze` from 16.1, and `ANALYZE=true npm run build` | `next analyze` and `next build --analyze` from 16.4. The webpack report needs `next build --webpack` | `next analyze --output` fails on 16.3.8. `ANALYZE=true next build` wrote no report on 16.5.3, and did with `--webpack`. `next build --analyze` wrote its report on 16.4.0 and 16.4.6. The [16.5 post](https://nextjs.org/blog/next-16-5) calls that flag new in 16.5, but the 16.4.0 package has it and the [Turbopack guide](https://nextjs.org/docs/app/guides/migrating/turbopack) says 16.4 |
| bundle.md, source-map-explorer | Command failed on a Vite 8 build | `--no-border-checks` | Ran 2.5.3 both ways |
| bundle.md and web-vitals.md, library sizes | lodash 70KB, zod 13KB, sanitize-html 25KB, marked 15KB, prism and shiki 30KB | Measured gzip sizes | Bundled with Rolldown and gzip level 9: marked 18.4.5, remark, prismjs 1.30.0, shiki 4.8.3, lodash 4.18.1, moment 2.31.0, date-fns 4.4.0, zod 4.6.7, sanitize-html 2.19.0. esbuild gave close numbers except zod, 91KB, so the bundler matters there |
| bundle.md, Script | `afterInteractive` "doesn't block INP" | It still runs on the main thread | [Script](https://nextjs.org/docs/app/api-reference/components/script) |
| profiling.md, web-vitals reporter | Inline callback | Module-level function | [useReportWebVitals](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals). After 4 re-renders an inline callback got TTFB 5 times, the new sample once |
| profiling.md, Chrome panel | Gray is idle, shifts are purple blocks, machines are 4-10x faster (no source) | Gray is system work, shifts have their own track, calibrated CPU presets | [Performance reference](https://developer.chrome.com/docs/devtools/performance/reference), DevTools source `models/trace/Styles.ts` |
| profiling.md, CI test | Named "under 100ms", asserted LCP under 2.5s | Name matches the assertion | Passed in Playwright 1.66.1, and failed with the limit set to 1 ms |
| web-vitals.md, hero image | Docs say eager or high fetch priority is enough | Eager in most cases. `fetchPriority` alone stays lazy | [Image](https://nextjs.org/docs/app/api-reference/components/image) |
| web-vitals.md, samples | `sanitize` import does not exist, `useState(null)` did not type-check, the `top` animation did not move | Default import, typed state, `position: relative` | Type check. Layout shift in Chromium: 0 before, 0.10 after, 0 for `transform` |
| rendering.md, memo and derived state samples | Props the component does not take, `useState([])` typed as `never[]` | Typed | Type check |
| rendering.md, per-asset sample | An image that was ready before mount never showed | Reads the store once, then subscribes. Keyed by `id`, or a new id with no bitmap keeps the old picture | Ran with and without the key in Chromium |
| server-components.md | "No fetch waterfall", and no word that lint reports the two-pass sample | Client-to-server only. Names `set-state-in-effect` | The file's own waterfall sample, and the lint run |
| data-and-lists.md, pagination | `findMany` returning `{ items, nextCursor }` | Your own query, with the rules it must follow | [Prisma pagination](https://www.prisma.io/docs/orm/prisma-client/queries/pagination) returns rows and skips the cursor row |

What was run:

- 132 sample parts type-checked in strict mode on TypeScript 7.1.2 and 6.0.3, with app names stubbed. Two planted errors failed. What is left are untyped parameters, and BAD and GOOD halves that clash or lose an import when split. Five parts are JSON, elided bodies or CSS, so they were not type-checked.
- The `recommended` preset on the same parts. The BAD samples for nested components, `lazy()` and `dynamic()` in render, and the reset Effect fail for the reason given.
- A production build in Chromium: hydration (mismatch, two-pass, `use(browser())`, and no Suspense boundary, which fails the build), Activity, nested components, `useDeferredValue` with and without `memo`, lazy state, updaters, an object snapshot, infinite scroll, image preload hints, `next/font`.

What the `bundle.md` sanitize call returned for markdown with an image, strikethrough, a fenced `js` block, a `javascript:` link, an `onerror` image and an iframe (marked 18.4.5, sanitize-html 2.19.0, in a production build):

```html
<p><img src="https://x/y.png" alt="a"> <del>x</del></p>
<pre><code class="language-js">let a=1
</code></pre>
<p><a>bad</a> <a href="https://x">ok</a></p>
<img src="x">
```

The iframe is gone. An SVG `onload`, `javascript:` and `data:` image sources, inline styles, other class names and a quote break-out in the fence language were removed or escaped too. Task-list checkboxes and table alignment are lost.

Not checked: the PDF canvas numbers (private project), the row counts for when to virtualize (no source found), the DevTools Profiler colours, and Next.js `next build --profile`. `onRender` did not fire in that build, but the test page was never shown to work in dev, so the result proves nothing.
