# React Compiler

React Compiler (formerly "React Forget") is a build-time tool that automatically memoizes components, hooks, JSX elements, and expensive calculations. It eliminates the need for most manual `memo`, `useMemo`, and `useCallback`.

## Contents

- Status
- What It Replaces
- What It Does NOT Handle
- Setup: Next.js
- Setup: Vite
- ESLint
- Rules of React (Required for Compiler)
- Opting Out (Per-Component)
- Migration Strategy
- Verify adoption

## Status

- **Stable build-time optimizer**; verify compatibility, diagnostics and rollout behavior in the target app
- **Available for React 17-18**: set the compiler's `target` option to `'17'` or `'18'` and install `react-compiler-runtime`
- **Native support in React 19**
- **Next.js 16** runs `babel-plugin-react-compiler`. An SWC pass limits that plugin to files with JSX or Hooks. Set top-level `reactCompiler` (moved out of `experimental` in 16.0.0). Next.js 16.3 added an experimental Rust compiler for Turbopack (`experimental.turbopackRustReactCompiler`); the Babel plugin is still the stable path.
- **Babel plugin** for non-Next.js projects

## What It Replaces

| Manual API | Compiler Equivalent | Keep Manual? |
|-----------|-------------------|--------------|
| `React.memo(Component)` | Auto-memoizes component output | Keep existing uses during adoption; remove only after behavior/performance checks |
| `useMemo(() => value, [deps])` | Auto-memoizes values | Can remain; inspect dependency/identity contracts before changing |
| `useCallback(fn, [deps])` | Auto-memoizes functions | Can remain; measure need and preserve external identity contracts |
| Inline `() => {}` props | Auto-stabilized | No — write naturally |
| Inline `{{ style }}` props | Auto-stabilized | No — write naturally |

## What It Does NOT Handle

- **Standalone utility functions** outside component/hook context
- **External state stores** (Zustand, Redux) — use selector patterns
- **DOM manipulation** — still need refs
- **Data fetching logic** — still need proper patterns
- **Code splitting** — still need dynamic imports

## Setup: Next.js

```bash
npm install -D babel-plugin-react-compiler
```

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactCompiler: true,
}

export default nextConfig
```

Annotation mode opts in per component with `'use memo'`:

```ts
const nextConfig: NextConfig = {
  reactCompiler: {
    compilationMode: 'annotation',
  },
}
```

## Setup: Vite

`@vitejs/plugin-react` 6 and later dropped the inline `babel` option. Use `reactCompilerPreset()` with `@rolldown/plugin-babel`.

```bash
npm install -D babel-plugin-react-compiler @rolldown/plugin-babel @babel/core
```

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

export default defineConfig({
  plugins: [
    react(),
    babel({
      presets: [reactCompilerPreset()],
    }),
  ],
})
```

`reactCompilerPreset({ target: '18' })` targets React 17 or 18. `@vitejs/plugin-react` 6.1 and later also has a `compiler: true` option that runs a Rust port. Install `oxc-transform-react` yourself or the build fails. Its README marks it experimental.

Older `@vitejs/plugin-react` (before 6) can still pass the plugin inline. Version 6 ignores this option without an error, so nothing gets compiled:

```ts
react({
  babel: {
    plugins: ['babel-plugin-react-compiler'],
  },
})
```

## ESLint

Compiler rules ship in `eslint-plugin-react-hooks` 7, in the `recommended` preset. The plugin README and the React Compiler 1.0 post recommend `recommended`. `recommended-latest` adds the plugin's bleeding-edge experimental rules on top (in 7.1.1, only `void-use-memo`). React's install page says the rules are in `recommended-latest`, which is true but not the only place.

```bash
npm install -D eslint-plugin-react-hooks@latest
```

```js
// eslint.config.js
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'

export default defineConfig([
  reactHooks.configs.flat.recommended,
])
```

The preset includes `react-hooks/purity`, `immutability`, `refs`, `use-memo`, `preserve-manual-memoization`, and the other compiler rules. `unsupported-syntax` and `incompatible-library` are warnings.

A lint report does not always mean the compiler skips the component. The lint preset turns on checks that `babel-plugin-react-compiler` 1.0.0 leaves off by default. When a component breaks one of these rules:

| Rule | Compiler, default options |
| --- | --- |
| `immutability`, `refs`, `globals`, `set-state-in-render`, `use-memo`, `preserve-manual-memoization`, `unsupported-syntax`, `incompatible-library` | Skips the component. The rest of the file still compiles |
| `set-state-in-effect`, `static-components`, `purity`, `error-boundaries` | Compiles it anyway |

## Rules of React (Required for Compiler)

The compiler requires code to follow these rules:

1. **Components and hooks must be pure** — same inputs = same output, no side effects during render
2. **Props and state are immutable** — never mutate, always create new references
3. **Hook return values and arguments are immutable** — don't mutate values from hooks
4. **Values are immutable after being passed to JSX** — don't mutate after rendering
5. **Follow the Rules of Hooks** — only call hooks at the top level, never conditionally

```tsx
// BAD: mutation during render. A write like item.x = 1 is reported and skipped,
// but this method call is not: lint is silent and the component still compiles.
// Catch it in review.
function Component({ items }) {
  items.sort()  // Mutates props!
  return <List items={items} />
}

// GOOD — compiler optimizes automatically
function Component({ items }) {
  const sorted = [...items].sort()  // New array, no mutation
  return <List items={sorted} />
}
```

## Opting Out (Per-Component)

```tsx
function LegacyComponent() {
  'use no memo'  // Skip compiler memoization for this component
  // Fix the Rules of React violation when you can
}
```

## Migration Strategy

1. **Turn on the `recommended` lint preset.** It flags most Rules of React violations, including some the compiler compiles anyway. Fix them as you go.
2. **Enable compiler on a single route/page** to verify behavior
3. **Roll out incrementally** — the compiler is designed for gradual adoption
4. **Existing memo/useMemo/useCallback can stay** — removing them may subtly change behavior, so do it gradually
5. **For compiled new code, start without routine manual memoization**. Add it only for an observed need; verify compilation coverage and behavior.

## Verify adoption

Check compilation coverage/diagnostics, behavior and production performance for the changed paths before expanding rollout. Compiler does not remove the need to profile, fix expensive algorithms or manage external subscription identity. Avoid unsourced percentage claims about authoring speed or component coverage as a reason to enable it in every project.

Sources: [React Compiler introduction](https://react.dev/learn/react-compiler/introduction), [incremental adoption](https://react.dev/learn/react-compiler/incremental-adoption). Setup sections retain the earlier targeted pass; current scoped check is recorded in [SOURCES.md](../SOURCES.md).
