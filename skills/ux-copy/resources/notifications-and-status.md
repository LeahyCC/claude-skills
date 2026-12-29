# Notifications and Status Messages

## Contents

- [Notification Type Decision Matrix](#notification-type-decision-matrix)
- [Copy by Severity](#copy-by-severity)
- [Severity and Visual Design](#severity-and-visual-design)
- [Actionable Notifications](#actionable-notifications)
- [Auto-Dismiss Rules](#auto-dismiss-rules)
- [Notification Copy Patterns](#notification-copy-patterns)
- [Greenfield Checklist](#greenfield-checklist)
- [Mature Codebase Checklist](#mature-codebase-checklist)
- [Sources](#sources)

Verified against: Nielsen Norman Group, Atlassian Design System, Shopify Polaris, Carbon Design System

Toast samples call Sonner, which shadcn installs for Radix projects. shadcn's Base UI set has its own toast: `toast.add({ title: "Changes saved" })`, with the button in `actionProps` and the time in `timeout`. Its button doesn't close the toast, so call `toast.close(id)` in `onClick`, with the id `toast.add()` returned. The older Radix `<Toast>` and `<ToastTitle>` components are deprecated. Base UI's toast file has parts with the same names, and those are fine: `<Toaster />` renders them for you.

## Notification Type Decision Matrix

Choose the right notification component based on urgency, persistence, and context:

| Type | Use When | Persistence | Position | Component |
|------|----------|-------------|----------|-----------|
| **Toast** | Confirming a completed action; non-critical info | Auto-dismiss (3-8s, 10s or more with a button) | Corner (bottom-right or top-right) | Toast / Sonner |
| **Banner** | System-wide issues; important updates; expiring trials | Until dismissed or resolved | Top of page, below nav | Alert |
| **Inline** | Field-level errors; contextual warnings for a specific section | Until condition is resolved | Adjacent to relevant content | Inline text / Alert |
| **Modal** | Critical errors requiring user decision; blocking issues | Until user responds | Center, with overlay | AlertDialog |

### When NOT to Use Each Type

| Type | Never use for |
|------|--------------|
| **Toast** | Errors the user must act on, critical info, complex messages |
| **Banner** | Success confirmations (too prominent), single-field errors (too far from context) |
| **Inline** | System-wide issues (too localized), success for unrelated actions |
| **Modal** | Routine confirmations, non-blocking info, success messages |

## Copy by Severity

### Success Messages

**Tone**: Brief, confident, past tense. Confirm and get out of the way.

```tsx
// FAIL — verbose, redundant
toast("Success! Your changes have been successfully saved!")

// PASS — brief, specific
toast("Changes saved")
```

**Patterns for success toasts:**

| Action | Copy | Not |
|--------|------|-----|
| Saved | "Changes saved" | "Your changes were saved successfully!" |
| Created | "Project created" | "Success! New project created!" |
| Sent | "Invite sent" | "Your invitation has been sent successfully" |
| Copied | "Copied to clipboard" | "Text successfully copied!" |
| Deleted | "Project deleted" | "The project has been successfully removed" |
| Updated | "Settings updated" | "Your settings have been updated" |

**Rule**: Success toasts are about 3 words. Name what happened. No exclamation marks. Polaris keeps them to 3 words, in the shape noun + verb ("Product updated").

### Error Messages

**Tone**: Specific, helpful. Always include a next step. An error the user must act on stays on the page. A 3-word status ("You're offline") can be a toast.

```tsx
// FAIL — toast disappears before user can act
toast.error("Error saving changes")

// PASS — persistent, with recovery path
<Alert variant="destructive">
  <AlertCircle className="h-4 w-4" />
  <AlertTitle>Couldn't save changes</AlertTitle>
  <AlertDescription>
    Check your connection and try again. Your edits are still here.
  </AlertDescription>
</Alert>
```

**Error notification placement:**

| Error type | Component | Why |
|-----------|-----------|-----|
| Field validation | Inline text below field | Adjacent to the problem |
| Form submission failure | Alert above form or inline | Persistent, near the action |
| API / system failure | Banner at top of page | System-wide visibility |
| Auth expired | Modal (AlertDialog) | Requires user action to continue |
| Network lost | Banner (persistent) | System-wide, ongoing condition |

### Warning Messages

**Tone**: Forward-looking, preventive. Help users avoid a problem before it happens.

```tsx
// FAIL — generic alarm
<Alert>
  <AlertTitle>Warning!</AlertTitle>
  <AlertDescription>Be careful with this action.</AlertDescription>
</Alert>

// PASS — specific prevention
<Alert>
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>This will affect 12 team members</AlertTitle>
  <AlertDescription>
    Changing the workspace timezone updates meeting times for everyone.
    Notify your team before proceeding.
  </AlertDescription>
</Alert>
```

**Common warning patterns:**

| Scenario | Copy |
|----------|------|
| Unsaved changes | "You have unsaved changes" |
| Trial expiring | "Your trial expires in 3 days. Upgrade to keep your data." |
| Approaching limit | "You've used 8 of 10 seats. Add more seats to invite new members." |
| Irreversible upcoming | "Once published, this post can't be moved back to draft." |
| Affecting others | "This change will affect all 12 team members." |

### Informational Messages

**Tone**: Neutral, factual. Provide context without urgency.

```tsx
// FAIL — unnecessary urgency
<Alert>
  <AlertTitle>Important notice!</AlertTitle>
  <AlertDescription>We've updated our privacy policy.</AlertDescription>
</Alert>

// PASS — calm, informative
<Alert>
  <Info className="h-4 w-4" />
  <AlertTitle>Privacy policy updated</AlertTitle>
  <AlertDescription>
    We've updated our privacy policy effective March 1.
    <a href="/privacy" className="underline">Read the changes</a>
  </AlertDescription>
</Alert>
```

## Severity and Visual Design

| Severity | Color Token | Icon | Auto-dismiss | Requires action |
|----------|------------|------|-------------|-----------------|
| **Success** | Green / `text-green-*` | Check circle | Yes (3-5s) | No |
| **Error** | `destructive` | Alert circle | No | Usually |
| **Warning** | Yellow / `text-yellow-*` | Triangle | No | Sometimes |
| **Info** | Blue / `text-blue-*` or muted | Info circle | No | No |

Source: Atlassian ("Messages use colors and icons to help indicate content and urgency")

## Actionable Notifications

The best notifications include a direct action that resolves the situation:

```tsx
// Without action — user must figure out what to do
toast("Export complete")

// With action — one click to the result
toast("Export complete", {
  duration: 10000,
  action: { label: "Download", onClick: downloadExport },
})
```

```tsx
// Without action — user must navigate manually
<Alert>
  <AlertTitle>New team member request</AlertTitle>
  <AlertDescription>Alex wants to join your team.</AlertDescription>
</Alert>

// With action — resolve inline
<Alert>
  <AlertTitle>Alex wants to join your team</AlertTitle>
  <AlertDescription className="flex items-center gap-2">
    <Button size="sm">Approve</Button>
    <Button size="sm" variant="outline">Decline</Button>
  </AlertDescription>
</Alert>
```

## Auto-Dismiss Rules

| Content | Auto-dismiss | Duration | Why |
|---------|-------------|----------|-----|
| Success confirmation | Yes | 3-5 seconds | User already saw the result in UI |
| Toast with a button (Undo) | Yes | 10 seconds or more | Time to read, reach and press it. Carbon keeps these until dismissed |
| Non-critical info | Yes | 5-8 seconds | Optional reading |
| Error the user must act on | Never | — | User needs time to read and act |
| Short status ("You're offline") | Yes | 3-5 seconds | Nothing to do. Keep it to about 3 words. |
| Warning | Never | — | Condition persists until resolved |
| Action required | Never | — | User must take action |

**Accessibility**: Pause auto-dismiss on hover/focus so users with motor or cognitive disabilities have time to read. Anything a toast says or offers must also exist somewhere that stays, such as a Trash folder for Undo. If the toast is the only way to do it, the time limit has to meet [WCAG 2.2 SC 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html).

## Notification Copy Patterns

### Progress Updates

For multi-step or long-running operations:

```tsx
// Phase 1 — Started
toast("Export started", { description: "We'll notify you when it's ready." })

// Phase 2 — Complete (new notification, not an edit)
toast("Export complete", {
  duration: 10000,
  action: { label: "Download CSV", onClick: downloadExport },
})
```

**Send a new notification when a long task completes.** The first toast has already gone, so there is nothing left to update. For a task of a few seconds, update one toast instead (`toast.promise`).

### Stacking / Grouping

When multiple notifications arrive, group them:

```tsx
// FAIL — separate toasts for each
// "File uploaded" × 5 toasts

// PASS — grouped
toast("5 files uploaded")
```

### Permission Requests

When requesting system permissions (notifications, location, camera):

```tsx
// FAIL — OS permission dialog with no context (user declines reflexively)
// Immediately triggers: "example.com wants to send notifications"

// PASS — explain value first, then request
<Alert>
  <AlertTitle>Get notified when your team mentions you</AlertTitle>
  <AlertDescription>
    Turn on notifications to stay in the loop.
    <Button size="sm" onClick={requestPermission}>Turn on</Button>
    <Button size="sm" variant="ghost" onClick={dismiss}>Not now</Button>
  </AlertDescription>
</Alert>
```

**Why**: People say yes more often when they know the reason. In a study of 15 mobile apps cited by [NN/g](https://www.nngroup.com/articles/permission-requests/), they were 12% more likely to grant a request that gave one.

In an iOS app, drop "Not now". Apple wants [one button](https://developer.apple.com/design/human-interface-guidelines/privacy) on a screen shown before the system prompt, titled "Continue" or "Next".

## Greenfield Checklist

1. Choose a toast library (with shadcn: Sonner on Radix, its own Toast on Base UI)
2. Define auto-dismiss duration per severity (success: 3-5s, any toast with a button: 10s or more)
3. Write success toast templates at about 3 words
4. Use Alert for errors the user must act on. A 3-word status can be a toast.
5. Add actions to notifications where possible
6. Implement pause-on-hover for auto-dismissing notifications

## Mature Codebase Checklist

```bash
# Find error toasts. An error the user must act on should be a persistent Alert. A 3-word status can stay a toast.
grep -rn 'toast.*error\|toast.*fail\|toast.*destructive' src/ --include="*.tsx" -i

# Find generic notification text
grep -rn '[">]\(Success!\|Error!\|Warning!\|Important\)' src/ --include="*.tsx"

# Find verbose success messages
grep -rn 'successfully\|has been.*saved\|has been.*created\|has been.*sent' src/ --include="*.tsx"

# Find notifications without actions (files with a toast or alert and no action at all)
grep -rl 'toast[.(]\|AlertTitle' src/ --include="*.tsx" | xargs -r grep -L 'Button\|action'
```

## Sources

- Nielsen Norman Group — [Indicators, Validations, and Notifications](https://www.nngroup.com/articles/indicators-validations-notifications/)
- Atlassian Design System — [Designing Messages](https://atlassian.design/foundations/content/designing-messages)
- Shopify Polaris: [Error messages](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/content/error-messages.mdx)
- Shopify Polaris: [Toast content guidelines](https://github.com/Shopify/polaris-react-archive/blob/main/polaris.shopify.com/content/components/deprecated/toast.mdx) (3 words, noun + verb, 10 seconds or more with an action)
- Carbon Design System: [Notifications](https://www.carbondesignsystem.com/building-blocks/core/patterns/notifications)
- Apple HIG — [Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)
