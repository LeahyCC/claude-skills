# Profiling and Measurement

**Rule: Never optimize without measuring first.** Premature optimization adds complexity for no proven benefit. The React team recommends measuring in production builds with CPU throttling to simulate real user devices.

## Contents

- React DevTools Profiler
- Chrome Performance Panel
- console.time for Specific Calculations
- web-vitals Library (Production Monitoring)
- Bundle Analysis
- Performance Testing in CI
- Measurement Workflow

## React DevTools Profiler

### Setup

1. Install [React Developer Tools](https://react.dev/learn/react-developer-tools) browser extension
2. Open DevTools → Profiler tab
3. Click Record → interact with your app → Stop

### Reading the Flamegraph

```
Each bar = one component render
Width = render duration (wider = slower)
Color:
  - Gray = did not render (skipped via memo)
  - Blue/teal = rendered (fast)
  - Yellow/orange = rendered (slow — investigate)
```

### Key Metrics

- **actualDuration** — time spent rendering this component tree (reflects memoization savings)
- **baseDuration** — estimated time without any memoization (worst case)
- **If actualDuration ≈ baseDuration** → memoization is not saving work in this tree
- **If actualDuration << baseDuration** → memoization is effective, keep it

### Programmatic Profiling

```tsx
import { Profiler } from 'react'

function onRender(
  id: string,
  phase: 'mount' | 'update' | 'nested-update',
  actualDuration: number,
  baseDuration: number,
  startTime: number,
  commitTime: number
) {
  // Profiling is off in production builds by default. To collect this
  // in production you need React's profiling build.
  if (actualDuration > 16) {
    // Took longer than one frame (16ms at 60fps)
    console.warn(`Slow render: ${id} took ${actualDuration.toFixed(1)}ms`)
  }
}

// Wrap the component tree you want to measure
<Profiler id="SearchResults" onRender={onRender}>
  <SearchResults query={query} />
</Profiler>
```

## Chrome Performance Panel

### Recording

1. DevTools → Performance → Record
2. Interact with the app (the specific action that feels slow)
3. Stop recording

### What to Look For

```
Main thread timeline:
├── Long yellow blocks = JavaScript execution (potential janks)
├── Purple blocks = Style and layout work
├── Green blocks = Paint (usually fine)
└── Gray blocks = System work, not free time

Long Task = anything > 50ms blocking the main thread
```

### A dev build is in the profile

A CPU profile of a dev server counts React's development instrumentation. On one PDF canvas the top of a dev profile included `exports.jsxDEV`, plus `now` and `run` with no source location. Name those symbols and leave them out of the app's cost. Quote frame numbers from a production build only. A dev build is a different program. The spa-performance skill says the same in `resources/measure.md`, next to the harness notes.

### CPU Throttling

**Critical**: Always profile with CPU throttling enabled. Your machine is probably faster than your users' devices.

1. Performance → Settings gear → CPU: **4x slowdown**, or **Calibrate** to get presets for low- and mid-tier phones
2. Now profile — this is closer to what users get. The slowdown is relative to your machine

## console.time for Specific Calculations

```tsx
// Measure if a calculation warrants useMemo
console.time('filter todos')
const filtered = todos.filter(t => t.completed)
console.timeEnd('filter todos')
// useMemo is for work that is noticeably slow, often a loop over thousands
// of objects, when the inputs rarely change. A fast filter does not need it.
// Also use it to keep a memo() child from re-rendering, or to stabilize a Hook dependency.
// Always measure in production builds, not development
```

## web-vitals Library (Production Monitoring)

Next.js has `useReportWebVitals` built in. Outside Next.js, install `web-vitals` and use the code in [web-vitals.md](./web-vitals.md#measuring-in-production).

The hook needs a Client Component, so put it in its own file and render it from `app/layout.tsx`.

```tsx
// app/_components/web-vitals.tsx, rendered once in app/layout.tsx
'use client'

import { useReportWebVitals } from 'next/web-vitals'

// Declared at module level. The hook replays every metric so far to each new
// function, so an inline callback sends duplicates when the component re-renders.
const sendMetric: Parameters<typeof useReportWebVitals>[0] = (metric) => {
  // Send to your analytics endpoint
  const body = JSON.stringify({
    name: metric.name,    // LCP, INP, CLS, FCP, TTFB
    value: metric.value,
    rating: metric.rating, // 'good', 'needs-improvement', 'poor'
    delta: metric.delta,
    id: metric.id,
  })

  // Use sendBeacon for reliability (survives page unload)
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/vitals', body)
  }
}

export function WebVitalsReporter() {
  useReportWebVitals(sendMetric)
  return null
}
```

### Thresholds (75th percentile)

| Metric | Good | Needs Improvement | Poor |
|--------|------|-------------------|------|
| LCP | <= 2.5s | 2.5s - 4.0s | > 4.0s |
| INP | <= 200ms | 200ms - 500ms | > 500ms |
| CLS | <= 0.1 | 0.1 - 0.25 | > 0.25 |
| FCP | <= 1.8s | 1.8s - 3.0s | > 3.0s |
| TTFB | <= 800ms | 800ms - 1.8s | > 1.8s |

## Bundle Analysis

### Next.js (Turbopack, v16.4+)

```bash
npx next analyze                 # Interactive UI
npx next analyze --output        # Writes .next/diagnostics/analyze, no server
npx next build --analyze         # v16.5+: report from the real production build
```

Next.js 16.1 shipped the command as `next experimental-analyze`. It became `next analyze` in 16.4, where the old name still works as an alias. On 16.1 to 16.3 only the old name works.

### Next.js (Webpack)

```bash
npm install @next/bundle-analyzer
```

```js
// next.config.js
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})
module.exports = withBundleAnalyzer({})
```

```bash
ANALYZE=true npx next build --webpack  # Opens treemap visualization
```

Next.js 16 builds with Turbopack by default. Without `--webpack` the plugin writes no report.

Next.js has announced that Next.js 17 will remove webpack and keep only Turbopack. Prefer `next analyze` in new setups.

### What to Look For

```
Red flags in bundle analysis:
├── Large libraries in the client bundle (see what `next analyze` reports)
│   ├── moment.js → use date-fns or Temporal
│   ├── lodash (full) → use lodash-es (Next optimizes lodash-es by default)
│   └── chart.js → dynamic import
├── Duplicated modules (same lib in multiple chunks)
├── Server-only code leaked to client bundle
└── Barrel import from a package that is not on Next's default optimizePackageImports list
```

## Performance Testing in CI

```tsx
// playwright performance test
import { test, expect } from '@playwright/test'

test('search page LCP is under 2.5s', async ({ page }) => {
  await page.goto('/search?q=test')

  const lcpTime = await page.evaluate(() => {
    return new Promise<number>((resolve) => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lcp = entries[entries.length - 1]
        resolve(lcp.startTime)
      })
      observer.observe({ type: 'largest-contentful-paint', buffered: true })
    })
  })

  expect(lcpTime).toBeLessThan(2500)
})
```

## Measurement Workflow

```
1. Identify the symptom (slow load, janky interaction, layout jump)
2. Open DevTools → Performance → Record with 4x CPU throttle
3. Reproduce the symptom
4. Stop recording → look for:
   - Long tasks (> 50ms yellow blocks)
   - Layout shifts (purple diamonds on the Layout shifts track)
   - React component renders (Profiler tab)
5. Identify the slowest component or longest task
6. Apply the targeted fix (see decision matrix in SKILL.md)
7. Re-measure to confirm improvement
8. Set up production monitoring with web-vitals
```
