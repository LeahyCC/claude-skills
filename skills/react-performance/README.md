# react-performance

Comprehensive React performance optimization for Claude Code — measurement-first methodology, Core Web Vitals, rendering optimization, React Compiler, Server Components, and bundle analysis.

## Install

```bash
npx skills add LeahyCC/claude-skills@react-performance
```

Or inside Claude Code:

```text
/plugin install react-performance --marketplace LeahyCC/claude-skills
```

## What It Does

Claude uses the description to decide relevance. Editing a `.tsx` file, including one under `src/features/`, does not itself load this skill. Path and shell patterns used to sit under `metadata` and were removed: nothing reads them, and a list there breaks the skill format.

It follows a measure-first approach, diagnosing before fixing, and is aware of React Compiler (it will not suggest manual memoization when the compiler already handles it).

## What's Different

Most React performance skills say "use React.memo everywhere."

| Other React skills | This skill |
| --- | --- |
| Use React.memo everywhere | Measure first. Is it actually slow? |
| No React Compiler awareness | Skips manual memoization when the compiler already handles it |
| No profiling guidance | Starts with the DevTools Profiler |
| Generic JS micro-optimizations | React patterns tied to LCP, INP, and CLS |
| Next.js only | Core React patterns, plus Next.js where the framework changes the answer |
| Trick lists | Anti-patterns, and why they hurt |

## Coverage

| Resource | Topics |
|----------|--------|
| [profiling.md](./resources/profiling.md) | React DevTools Profiler, Chrome Performance, dev-build symbols, web-vitals, bundle analysis, CI testing |
| [rendering.md](./resources/rendering.md) | State colocation, children pattern, components declared at top level, useTransition (including async), useDeferredValue, Activity, memo, useCallback, context, a per-asset update under a large tree, lazy useState and updaters, narrow effect dependencies, useEffectEvent, app-wide init |
| [bundle.md](./resources/bundle.md) | Code splitting, tree shaking, dynamic imports, Server Components for zero-JS |
| [web-vitals.md](./resources/web-vitals.md) | LCP, INP, CLS — causes, thresholds, React-specific fixes |
| [server-components.md](./resources/server-components.md) | Server vs Client decision, composition, streaming, parallel fetching, hydration mismatch cost, `use(browser())` |
| [data-and-lists.md](./resources/data-and-lists.md) | Virtualization (react-window 2, react-virtuoso), pagination, infinite scroll, Web Workers |
| [assets.md](./resources/assets.md) | next/image, next/font, Script loading, video, preloading |
| [react-compiler.md](./resources/react-compiler.md) | Setup for Next.js and Vite, ESLint preset, what it replaces, Rules of React, migration strategy |

## Verified Against

- [React documentation](https://react.dev) (React 19+)
- [Web Vitals specification](https://web.dev/articles/vitals)
- [Next.js components](https://nextjs.org/docs/app/api-reference/components) and [package bundling](https://nextjs.org/docs/app/guides/package-bundling) docs

Every review, with what was checked and when, is in [SOURCES.md](SOURCES.md). The latest pass checked the whole skill against React 19.3.1, React Compiler 1.0, Next.js 16.5.3 and web-vitals 6.2.3, and ran the samples.

## License

[MIT](../../LICENSE)
