# Bundle Optimization

## Contents

- Diagnosis First
- Code Splitting with Dynamic Imports
- Tree Shaking
- Server Components for Zero-JS
- Measuring Bundle Impact
- Third-Party Script Loading

## Diagnosis First

Before optimizing, understand what's in your bundle:

```bash
# Next.js Turbopack (v16.4+; on 16.1 to 16.3 the command is `next experimental-analyze`)
npx next analyze
npx next analyze --output   # writes .next/diagnostics/analyze

# v16.4+: write the report during the production build, no second compile
npx next build --analyze

# v16.4+: export a saved snapshot
npx next analyze --output --snapshot before
npx next analyze export --snapshot before

# Next.js Webpack, with @next/bundle-analyzer set up (Next.js 17 is set to remove webpack).
# Next.js 16 builds with Turbopack by default, and the plugin writes no report there.
ANALYZE=true npx next build --webpack

# Any React app built with source maps. Point it at your output folder.
# Without --no-border-checks it rejects the maps Vite 8 writes.
npx source-map-explorer 'dist/assets/*.js' --no-border-checks
```

### Red Flags

| Finding | Impact | Fix |
|---------|--------|-----|
| Large library in the client bundle | Slow initial load | Measure with `next analyze`, then dynamic import or a Server Component |
| Barrel import that Next does not already optimize | Extra modules downloaded | `experimental.optimizePackageImports` |
| moment.js / lodash (full) | About 20-25KB gzipped each, moment about 80KB with all locales | date-fns / lodash-es with tree shaking |
| Same module in multiple chunks | Duplicate download | Check import paths, use shared chunk |
| Server-only code in client bundle | Security + size | Move to Server Component |

## Code Splitting with Dynamic Imports

### next/dynamic (Next.js)

Call `dynamic()` at the top level of the module, like `React.lazy`. Next.js needs it there to match and preload the chunk. A call inside a component also makes a new component type on every render, which remounts it.

```tsx
'use client'  // ssr: false only works in a Client Component
import dynamic from 'next/dynamic'

// Heavy chart library — only loaded when component is needed
const Chart = dynamic(() => import('../components/Chart'), {
  loading: () => <ChartSkeleton />,
  ssr: false,  // Skip SSR if component uses browser APIs (canvas, window)
})

// Named export
const Modal = dynamic(
  () => import('../components/Dialogs').then(mod => mod.ConfirmModal)
)

// BAD: dynamic() inside the component
function Dashboard({ showAnalytics }: { showAnalytics: boolean }) {
  const Analytics = dynamic(() => import('../components/Analytics'))
  return showAnalytics ? <Analytics /> : null
}

// GOOD: declared once at module level, rendered conditionally.
// The chunk is only fetched when Analytics first renders.
const Analytics = dynamic(() => import('../components/Analytics'))

function Dashboard({ showAnalytics }: { showAnalytics: boolean }) {
  return showAnalytics ? <Analytics /> : null
}
```

Sources: [Lazy loading (App Router)](https://nextjs.org/docs/app/guides/lazy-loading), [Lazy loading (Pages Router), top-level rule](https://nextjs.org/docs/pages/guides/lazy-loading).

### React.lazy (Any React app)

```tsx
import { lazy, Suspense } from 'react'

// MUST be at module top level — never inside a component
const HeavyEditor = lazy(() => import('./HeavyEditor'))

function Page() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <HeavyEditor />
    </Suspense>
  )
}

// WRONG — causes state reset on every render
function Page() {
  const Editor = lazy(() => import('./HeavyEditor'))  // DON'T
  return <Editor />
}
```

### Lazy-Load Libraries on Demand

```tsx
'use client'

export default function Search({ items }: { items: Item[] }) {
  const [results, setResults] = useState(items)

  async function handleSearch(query: string) {
    // fuse.js only loaded when user actually searches
    const Fuse = (await import('fuse.js')).default
    const fuse = new Fuse(items, { keys: ['name', 'description'] })
    setResults(fuse.search(query).map(r => r.item))
  }

  return (
    <>
      <input onChange={e => handleSearch(e.target.value)} />
      <ResultsList items={results} />
    </>
  )
}
```

### Preload on Intent

```tsx
'use client'

// Start loading when user hovers (before they click)
function EditButton({ onEdit }: { onEdit: () => void }) {
  function handleMouseEnter() {
    // Preload the editor chunk
    import('../components/ListingEditor')
  }

  return (
    <button
      onMouseEnter={handleMouseEnter}
      onClick={onEdit}
    >
      Edit
    </button>
  )
}
```

## Tree Shaking

### Packages with many exports

```tsx
// In Next.js this barrel import is fine. lucide-react, date-fns, lodash-es,
// and the heroicons entry points (@heroicons/react/20/solid, 24/solid, 24/outline)
// are optimized by default.
import { Search, Home, User } from 'lucide-react'

// For a package that is not on that default list, add it.
// The option is still under experimental.
// next.config.ts
export default {
  experimental: {
    optimizePackageImports: ['some-other-package'],
  },
}
```

### Side Effect-Free Imports

```tsx
// Ensure package.json marks side-effect-free modules
// package.json (JSON has no comments, so drop these when you copy)
{
  "sideEffects": false  // Allows bundler to tree-shake unused exports
}

// Or be specific
{
  "sideEffects": ["*.css", "*.global.js"]  // Only these have side effects
}
```

## Server Components for Zero-JS

```tsx
// BEFORE: Heavy library in a Client Component
'use client'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

function Description({ markdown }: { markdown: string }) {
  const html = DOMPurify.sanitize(marked.parse(markdown, { async: false }))
  return <div dangerouslySetInnerHTML={{ __html: html }} />
}

// AFTER: Libraries stay on server, client gets only HTML
// No 'use client' — this is a Server Component
// Keep the sanitize step: marked does not sanitize its output.
// sanitize-html runs in Node without a DOM. DOMPurify needs one.
import { marked } from 'marked'
import sanitizeHtml from 'sanitize-html'

function Description({ markdown }: { markdown: string }) {
  // The defaults drop images, ~~strikethrough~~ and class names without an error.
  // Allow what your content uses. This list still drops task-list checkboxes and
  // table alignment.
  const html = sanitizeHtml(marked.parse(markdown, { async: false }), {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'del']),
    allowedClasses: { code: ['language-*'] },
  })
  return <div dangerouslySetInnerHTML={{ __html: html }} />
}
// Neither library appears in the client bundle
```

### Common Libraries to Move to Server Components

| Library | Size (gzipped) | Server Component? |
|---------|---------------|-------------------|
| marked | ~23KB | Yes, rendering only |
| remark + remark-html | ~45KB | Yes, rendering only |
| prism / shiki | ~7KB core / ~48KB before languages, themes and the regex engine | Yes, syntax highlighting |
| date-fns (full) | ~20KB | Depends — format on server, use client for relative time |
| lodash | ~25KB | Yes if used for data transforms |
| zod | ~22KB (`zod/mini` ~4KB) | Server-side validation; client needs it for forms |
| sanitize-html | ~71KB | Yes, sanitization before render |

## Measuring Bundle Impact

```tsx
// Check what a specific import adds to the bundle
// https://bundlephobia.com/package/[package-name]

// Or locally:
import { BundleAnalyzerPlugin } from 'webpack-bundle-analyzer'
// Look at the "parsed" size (minified code the browser parses), not "stat" (source before minifying).
// "gzip" is closer to the bytes on the wire.
```

## Third-Party Script Loading

```tsx
import Script from 'next/script'

// Load analytics after some hydration. It still runs on the main thread, so it can still hurt INP
<Script
  src="https://www.googletagmanager.com/gtag/js"
  strategy="afterInteractive"  // Default: loads after some hydration
/>

// Load non-critical scripts when browser is idle
<Script
  src="https://connect.facebook.net/en_US/sdk.js"
  strategy="lazyOnload"  // Loads during idle time
/>

// Worker strategy: runs in a web worker. Experimental, needs
// experimental.nextScriptWorkers, and works only in the Pages Router (pages/).
<Script
  src="/heavy-analytics.js"
  strategy="worker"
/>
```
