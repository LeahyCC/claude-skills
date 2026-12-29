# Setup

Vitest config, the setup file, choosing a DOM, custom renders with providers, hooks, and what jsdom does not have.

## Contents

- [Packages](#packages)
- [vitest.config.ts](#vitestconfigts)
- [The setup file and cleanup](#the-setup-file-and-cleanup)
- [jsdom, happy-dom, or a real browser](#jsdom-happy-dom-or-a-real-browser)
- [What jsdom does not have](#what-jsdom-does-not-have)
- [Custom render with providers](#custom-render-with-providers)
- [Testing a hook](#testing-a-hook)
- [StrictMode](#strictmode)

## Packages

```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom
```

`@testing-library/dom` is a peer dependency of `@testing-library/react` 16 and of `@testing-library/jest-dom` 8. Install it yourself: without it, imports fail.

- jest-dom 8 supports Vitest 5 and later only. On Vitest 4 or earlier, stay on jest-dom 7 and upgrade the two together.
- Vitest 5 needs Node 22 and Vite 6.4 or later. jsdom 31 needs Node 22.22.2, 24.15, or 26 and later.
- `@vitejs/plugin-react` 6 needs Vite 8. On Vite 6 or 7, use `@vitejs/plugin-react` 5.
- Use npm 11.6 or later. Older npm, including the npm 10 that ships with Node 22, can crash on `npm install` with `Cannot read properties of null (reading 'edgesOut')`, depending on the Vitest version. The versions tested are in [SOURCES.md](../SOURCES.md#npm-and-vitest-versions).

## vitest.config.ts

```ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    restoreMocks: true,
  },
})
```

- `restoreMocks: true` restores every `vi.spyOn` before each test, so a spy on `console.error` or `Date.now` in one test cannot leak into the next.
- Next.js projects add `vite-tsconfig-paths` to the plugins so `@/` imports resolve, as in the [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest). On Vite 8, `resolve: { tsconfigPaths: true }` does the same without the plugin, and Vite prints a notice telling you to switch.
- Per-file environments: a `// @vitest-environment node` comment at the top of a server-only test file skips the DOM cost.

## The setup file and cleanup

```ts
// vitest.setup.ts
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Without this, React never prints its act warnings under `globals: false`.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

afterEach(() => {
  cleanup()
})
```

RTL unmounts rendered trees after each test only when a global `afterEach` exists. Vitest's `globals` option defaults to `false`, so with a default config **no cleanup runs**: every `render` adds to the same `document.body`, and the second test in a file finds two of everything (`Found multiple elements with the role "button"`). Either call `cleanup` as above or set `globals: true`. The explicit call works either way.

The same missing globals leave `IS_REACT_ACT_ENVIRONMENT` unset, which silences React's `act` warnings. `globals: true` sets it through RTL. The line above sets it without globals. See [async.md](./async.md#act-warnings).

`@testing-library/jest-dom/vitest` adds the matchers to Vitest's `expect` and their types. Keep the setup file as `.ts` and inside `tsconfig.json` `include` so the editor sees the types.

## jsdom, happy-dom, or a real browser

| Option | Good for | Watch for |
| --- | --- | --- |
| `environment: 'jsdom'` | The default for RTL. Widest API coverage of the simulated DOMs. | No layout, no real CSS, missing browser APIs (next section). |
| `environment: 'happy-dom'` | Faster startup on large suites. | Less complete than jsdom. Run the suite on both before switching. |
| Vitest browser mode with `vitest-browser-react` | Layout, real CSS, focus, pointer events, canvas, `IntersectionObserver`. | Slower. `render` is `async` (`await render(...)`), assertions use `await expect.element(locator)`, and events come from `userEvent` in `vitest/browser`, which drives the real browser. Do not mix in `@testing-library/user-event` there: it simulates events. Text must match in full there: use `toMatchTextContent`, not `toHaveTextContent`, for part of the text or a regex, and `getByText` is exact. |

Most component suites stay on jsdom and move the few tests that need layout or real CSS to a browser-mode project (Vitest `projects`) or to Playwright.

## What jsdom does not have

Checked in jsdom 31.3 under Vitest 5:

```tsx test
import { expect, test } from 'vitest'

test('jsdom gaps', () => {
  expect(window.matchMedia('(min-width: 500px)').matches).toBe(true)
  expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(false)
  expect(globalThis.ResizeObserver).toBeUndefined()
  expect(globalThis.IntersectionObserver).toBeUndefined()
  expect(Element.prototype.scrollIntoView).toBeUndefined()
  expect(HTMLDialogElement.prototype.showModal).toBeUndefined()

  const box = document.createElement('div')
  box.style.width = '300px'
  document.body.append(box)
  expect(box.getBoundingClientRect().width).toBe(0)

  expect(window.location.href).toBe('http://localhost:3000/')
})
```

`window.matchMedia` is not in that list: jsdom 31.1 added it. On jsdom 31.0 or earlier it is missing, and a component that calls it crashes with `window.matchMedia is not a function`. jsdom's version answers from a 1024 by 768 window, so `(min-width: 500px)` matches and `(prefers-color-scheme: dark)` does not. Stub it when a test needs a different answer, or on an older jsdom.

Components that call the missing APIs crash with `TypeError: ... is not a function`, or `ReferenceError: ResizeObserver is not defined` for the observers, before any assertion. Stub only what the component under test uses, in the setup file or the test:

```ts
// vitest.setup.ts: stub only what your components call
import { vi } from 'vitest'

// Setup files also run for `@vitest-environment node` test files, which have no window.
if (typeof window !== 'undefined') {
  // Needed on jsdom 31.0 or earlier, or to force `matches`.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  Element.prototype.scrollIntoView = vi.fn()

  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
```

Because sizes are always 0, anything that depends on measurement (virtualised lists, auto-sizing text, responsive breakpoints from `ResizeObserver`) renders differently from a browser. Test those in browser mode, or inject the size as a prop.

## Custom render with providers

When most components need the same providers (theme, router, query client, i18n), wrap `render` once and import it from your own test utils instead of `@testing-library/react`.

```tsx test
import { render, screen } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { createContext, use } from 'react'
import { expect, test } from 'vitest'

type Theme = 'light' | 'dark'
const ThemeContext = createContext<Theme>('light')

function ThemedBadge() {
  const theme = use(ThemeContext)
  return <span role="status">Theme: {theme}</span>
}

// test-utils.tsx: re-export everything, override render.
function renderWithProviders(ui: ReactElement, { theme = 'light' }: { theme?: Theme } = {}) {
  function Providers({ children }: { children: ReactNode }) {
    return <ThemeContext value={theme}>{children}</ThemeContext>
  }
  return render(ui, { wrapper: Providers })
}

test('reads the theme from the provider', () => {
  renderWithProviders(<ThemedBadge />, { theme: 'dark' })
  expect(screen.getByRole('status')).toHaveTextContent('Theme: dark')
})
```

- Take per-test values as options (`theme`, initial route, a pre-filled query cache) and build fresh instances inside the function. A provider value created at module scope is shared by every test in the file.
- `rerender(ui)` keeps the same wrapper.

## Testing a hook

Test a hook through a component that uses it when one exists: that is what users see. Use `renderHook` from `@testing-library/react` for hooks shared across many components or published as a library. Do not install `@testing-library/react-hooks`: its README says React 18 support went into RTL's own `renderHook` instead.

```tsx test
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { expect, test } from 'vitest'

function useCounter(start = 0) {
  const [count, setCount] = useState(start)
  return { count, increment: () => setCount((c) => c + 1) }
}

test('increments from the start value', () => {
  const { result, rerender } = renderHook((start: number) => useCounter(start), {
    initialProps: 5,
  })

  act(() => {
    result.current.increment()
  })
  expect(result.current.count).toBe(6)

  rerender(10)
  expect(result.current.count).toBe(6)
})
```

- `result.current` is the latest committed value. Read it after `act`, never save it to a variable before the update.
- Call state setters returned by the hook inside `act`, because no Testing Library helper is doing it for you.
- `initialProps` is not passed to `wrapper`. To give the wrapper props, build it in a closure as in the custom render above.

## StrictMode

`render(ui, { reactStrictMode: true })`, or `configure({ reactStrictMode: true })` in the setup file, renders inside `<StrictMode>`. Effects then mount, unmount, and mount again, as in development. Turn it on if the app runs in StrictMode in development, so tests catch effects that break on a second run.
