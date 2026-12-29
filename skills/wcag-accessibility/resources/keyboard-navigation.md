# Keyboard Navigation

WCAG Success Criteria: 2.1.1 (Keyboard), 2.1.2 (No Keyboard Trap), 2.4.1 (Bypass Blocks), 2.4.3 (Focus Order), 2.4.7 (Focus Visible, AA), 2.4.11 (Focus Not Obscured, AA). 2.4.13 (Focus Appearance) is AAA.

## Contents

- [Core Requirements](#core-requirements)
- [Focus Management](#focus-management)
- [Common Keyboard Patterns (WAI-ARIA)](#common-keyboard-patterns-wai-aria)
- [Skip Links](#skip-links)
- [Common Failures](#common-failures)

## Core Requirements

1. **All interactive elements** must be reachable via keyboard (Tab, Shift+Tab)
2. **All actions** must be triggerable via keyboard (Enter, Space, Arrow keys)
3. **Focus must never be trapped** — user can always Tab away (except modal dialogs)
4. **Focus must be visible** — clear, high-contrast focus indicator
5. **Focus order must be logical** — follows visual/reading order

## Focus Management

### Focus Ring Styling

```tsx
// Good: visible outline, as long as --ring has 3:1 against the page (see below)
<button className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
  Click me
</button>

// Good: ring style, with the same 3:1 check
<button className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
  Click me
</button>

// BAD — removes focus indicator entirely
<button className="outline-none focus:outline-none">
  Click me
</button>
```

**Never remove focus indicators.** If the default browser outline doesn't match your design, replace it — don't remove it.

A focus indicator you style needs 3:1 against the colors next to it (1.4.11). The default shadcn light `--ring`, `oklch(0.708 0 0)`, is only 2.6:1 on white, and the `ring-ring/50` its components use is 1.5:1. Darken the token (`oklch(0.556 0 0)` is 4.7:1 on white) and drop the `/50`.

In Tailwind v4, `outline-none` sets `outline-style: none`. The old v3 behavior is now `outline-hidden`, which hides the outline in normal mode but keeps a 2px outline when Windows forced colors mode is on. If you swap the outline for a ring (a box-shadow, which forced colors mode drops), use `focus-visible:outline-hidden` so the focus indicator survives. Without the `focus-visible:` prefix, every button shows that outline in forced colors mode whether it has focus or not:

```tsx
// Ring in normal mode, real outline in forced colors mode
<button className="focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">Save</button>
```

### Focus Visible (WCAG 2.4.7, AA)

A keyboard user must be able to see which element has focus. Replace a weak outline. Do not remove it.

### Focus Not Obscured (WCAG 2.4.11, AA)

When a component receives keyboard focus, author-created content must not entirely hide it. Sticky headers and footers are the usual cause. Browser chrome is outside this criterion.

```tsx
// FAIL: Shift+Tab back to this link and it sits under the sticky header
<a href="#details">Details</a>

// PASS: scroll margin keeps the focused link below a 4rem header
<a className="scroll-mt-16" href="#details">Details</a>

// PASS: the same fix for the whole page
<html lang="en" className="scroll-pt-16">...</html>
```

### Focus Appearance (WCAG 2.4.13, AAA)

Not required for Level AA. When you meet it, part of the indicator is at least as large as a 2 CSS pixel perimeter of the unfocused component, and those pixels change by at least 3:1 between the focused and unfocused states.

### Tab Order

```tsx
// Natural tab order follows DOM order — preferred
<nav>
  <a href="/home">Home</a>        {/* Tab 1 */}
  <a href="/about">About</a>      {/* Tab 2 */}
  <a href="/contact">Contact</a>  {/* Tab 3 */}
</nav>

// Use tabIndex only when necessary
<div tabIndex={0}>Focusable div</div>     {/* Added to tab order */}
<div tabIndex={-1}>Programmatic only</div> {/* Focusable via JS, not Tab */}

// NEVER use positive tabIndex — it breaks natural order
<div tabIndex={5}>Don't do this</div>      {/* BAD */}
```

### Programmatic Focus

```tsx
// Move focus after dynamic changes
const dialogRef = useRef<HTMLDivElement>(null)

useEffect(() => {
  if (isOpen) {
    dialogRef.current?.focus()
  }
}, [isOpen])

// Return focus when closing
const triggerRef = useRef<HTMLButtonElement>(null)

const handleClose = () => {
  setIsOpen(false)
  triggerRef.current?.focus() // Return focus to trigger
}
```

## Common Keyboard Patterns (WAI-ARIA)

### Buttons

```
Enter or Space → Activate
```

```tsx
// Native <button> handles this automatically
<button onClick={handleClick}>Save</button>

// Custom button — must add keyboard handling
<div
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick()
    }
  }}
>
  Save
</div>

// Better: just use <button> — it's free
```

### Modal Dialogs (Focus Trap)

```
Tab → Cycle through focusable elements inside dialog
Shift+Tab → Cycle backward
Escape → Close dialog
```

```tsx
// Focus trap pattern
// a[href], not [href], which also matches the <use href> inside an SVG icon
const FOCUSABLE =
  'a[href], button:enabled, input:enabled:not([type="hidden"]), select:enabled, textarea:enabled, summary, iframe, audio[controls], video[controls], [contenteditable="true"], [tabindex]:not([tabindex="-1"])'

// Newest last. Only the newest dialog traps, or two open dialogs would fight over focus.
const openDialogs: HTMLElement[] = []

function Dialog({ isOpen, onClose, title, children }: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Runs on open and close only. Do not add onClose here: parents pass a new arrow on every
  // render, and focus would jump back to the first control on each keystroke.
  // Do not use autoFocus inside: it moves focus before this runs, so the trigger is not recorded.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return
    const trigger = document.activeElement as HTMLElement | null

    // Query each time, because controls get disabled, hidden, or added while the dialog is open
    const controls = () =>
      [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) =>
        el.checkVisibility({ visibilityProperty: true })
      )
    // With no control inside, focus the dialog itself
    const focusFirst = () => (controls()[0] ?? dialog).focus()
    const isNewest = () => openDialogs.at(-1) === dialog

    // On the document, not the dialog: a button that disables itself drops focus to <body>
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isNewest()) return
      if (e.key === 'Escape') { onCloseRef.current(); return }
      if (e.key !== 'Tab') return

      const items = controls()
      const active = document.activeElement
      if (!dialog.contains(active)) {
        e.preventDefault()
        focusFirst()
      } else if (e.shiftKey && (active === dialog || active === items[0])) {
        e.preventDefault()
        ;(items.at(-1) ?? dialog).focus()
      } else if (!e.shiftKey && active === (items.at(-1) ?? dialog)) {
        e.preventDefault()
        focusFirst()
      }
    }
    // Catches the ways out that the Tab check cannot see, such as a radio group at the end
    const onFocusIn = (e: FocusEvent) => {
      if (isNewest() && !dialog.contains(e.target as Node)) focusFirst()
    }

    openDialogs.push(dialog)
    focusFirst()
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      openDialogs.splice(openDialogs.indexOf(dialog), 1)
      trigger?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef} tabIndex={-1}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </div>
  )
}
```

> **Note**: A dialog needs an accessible name (`aria-labelledby` or `aria-label`). Prefer a native `<dialog>` opened with `showModal()`, or Radix UI Dialog. Both keep focus off the page behind, make it unreachable, and close on Escape, so you write none of the trap code above. Source: [APG Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

### Dropdown Menu

```
Enter/Space → Open menu, activate item
Arrow Down/Up → Move between items
Home/End → Jump to first/last item
Escape → Close menu
Character key → Jump to matching item
```

### Tabs

```
Arrow Left/Right → Switch tabs (horizontal)
Arrow Up/Down → Switch tabs (vertical)
Home/End → First/last tab
```

### Accordion

```
Enter/Space → Toggle section
Tab → Next header (every header is a button in the page Tab order)
```

The APG accordion pattern lists no arrow-key, Home, or End behavior. Add them only if you want them, and keep Tab working.

## Skip Links

Allow keyboard users to bypass repetitive navigation:

```tsx
// First focusable element on the page
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow-lg"
>
  Skip to main content
</a>

// Target
<main id="main-content" tabIndex={-1}>
  ...
</main>
```

## Common Failures

### Click-Only Handlers on Non-Interactive Elements

```tsx
// FAIL — div with onClick is not keyboard accessible
<div onClick={handleClick}>Click me</div>

// PASS — use a button
<button onClick={handleClick}>Click me</button>

// PASS — if you must use a div, add keyboard support
<div
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick()
    }
  }}
>
  Click me
</div>
```

### Hover-Only Interactions

```tsx
// FAIL — tooltip only appears on hover
<div onMouseEnter={show} onMouseLeave={hide}>
  <Tooltip>{content}</Tooltip>
</div>

// PASS: also triggers on focus. 1.4.13 still needs Escape to close it (see SKILL.md)
<div
  onMouseEnter={show}
  onMouseLeave={hide}
  onFocus={show}
  onBlur={hide}
  tabIndex={0}
>
  <Tooltip>{content}</Tooltip>
</div>
```

### Scroll Containers

Chrome 132 and later make a scroller keyboard-focusable by default when it has no focusable children. axe still ships the `scrollable-region-focusable` rule for Safari, so keep `tabIndex={0}`. Sources: [Chrome for Developers](https://developer.chrome.com/blog/keyboard-focusable-scrollers), [axe rule list](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md).

```tsx
// Scrollable regions need to be keyboard accessible
<div
  className="overflow-auto"
  tabIndex={0}
  role="region"
  aria-label="Search results"
>
  {/* scrollable content */}
</div>
```
