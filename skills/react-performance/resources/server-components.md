# Server Components

## Contents

- Performance Benefits
- Decision Matrix: Server vs Client
- Composition Pattern
- Parallel Data Fetching
- Server Actions for Mutations
- Hydration Mismatches Cost Time
- Common Mistakes

## Performance Benefits

1. **Zero client JavaScript** — libraries used only for rendering stay on the server
2. **No client-to-server fetch waterfall** — data fetching happens on the server, close to the database. Sequential awaits there still add up (see Parallel Data Fetching)
3. **Streaming** — content arrives progressively, not all-or-nothing
4. **Smaller bundle** — heavy libraries (markdown, syntax highlighting, sanitization) never ship to client

## Decision Matrix: Server vs Client

| Need | Use | Why |
|------|-----|-----|
| Data fetching | Server Component | Direct DB/API access, no client waterfall |
| Static content rendering | Server Component | Zero JS shipped |
| Heavy library (markdown, syntax highlight) | Server Component | Library stays on server |
| Access to secrets (API keys, tokens) | Server Component | Never exposed to client |
| Interactivity (onClick, onChange) | Client Component | Event handlers need browser |
| State (useState, useReducer) | Client Component | State lives in browser |
| Effects (useEffect) | Client Component | Lifecycle needs browser |
| Browser APIs (localStorage, window) | Client Component | Only available in browser |

## Composition Pattern

The key pattern: Server Components fetch data and render static content. Client Components add interactivity. Compose them together.

```tsx
// Server Component — fetches data, renders static content
// app/listings/[id]/page.tsx (no 'use client' directive)
import { getListing } from '@/lib/db'
import LikeButton from './LikeButton'       // Client Component
import ShareButton from './ShareButton'     // Client Component

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params                  // Next.js 15+: params is a Promise
  const listing = await getListing(id)         // Direct DB access

  return (
    <article>
      <h1>{listing.title}</h1>                    {/* Static — zero JS */}
      <p>{listing.description}</p>                 {/* Static — zero JS */}
      <PriceDisplay price={listing.price} />       {/* Server Component */}
      <div className="flex gap-2">
        <LikeButton listingId={listing.id} />      {/* Interactive — client JS */}
        <ShareButton url={`/listings/${listing.id}`} /> {/* Interactive */}
      </div>
    </article>
  )
}
```

### Push 'use client' to the Leaves

```tsx
// BAD — entire page is a Client Component
'use client'
export default function Page() {
  const [liked, setLiked] = useState(false)
  return (
    <div>
      <Header />         {/* All of this is now client JS */}
      <Navigation />     {/* Even though it's static */}
      <Content />        {/* Entire page ships as JS */}
      <button onClick={() => setLiked(!liked)}>Like</button>
      <Footer />
    </div>
  )
}

// GOOD — only the interactive leaf is a Client Component
// page.tsx (Server Component)
export default function Page() {
  return (
    <div>
      <Header />         {/* Server — zero JS */}
      <Navigation />     {/* Server — zero JS */}
      <Content />        {/* Server — zero JS */}
      <LikeButton />     {/* Client — minimal JS */}
      <Footer />         {/* Server — zero JS */}
    </div>
  )
}

// LikeButton.tsx
'use client'
export default function LikeButton() {
  const [liked, setLiked] = useState(false)
  return <button onClick={() => setLiked(!liked)}>Like</button>
}
```

### Server Children in Client Wrappers

```tsx
// Server Component can be passed as children to Client Component
// The server content renders on the server, then hydrates inside the client wrapper

// Modal.tsx (Client Component)
'use client'
export default function Modal({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {open && <dialog open>{children}</dialog>}
    </>
  )
}

// page.tsx (Server Component)
import Modal from './Modal'
import ListingDetails from './ListingDetails'  // Server Component

export default async function Page() {
  return (
    <Modal>
      <ListingDetails />  {/* Rendered on server, passed as children */}
    </Modal>
  )
}
```

## Parallel Data Fetching

```tsx
// BAD — sequential fetches (waterfall)
async function Page() {
  const listing = await getListing(id)        // 200ms
  const reviews = await getReviews(id)        // 300ms
  const similar = await getSimilar(id)        // 200ms
  // Total: 700ms

  return <div>...</div>
}

// GOOD — parallel fetches
async function Page() {
  const [listing, reviews, similar] = await Promise.all([
    getListing(id),     // 200ms ┐
    getReviews(id),     // 300ms ├── All run concurrently
    getSimilar(id),     // 200ms ┘
  ])
  // Total: 300ms (limited by slowest)

  return <div>...</div>
}

// BEST — streaming with Suspense boundaries
async function Page() {
  const listing = await getListing(id)  // Critical — await

  return (
    <div>
      <ListingHeader listing={listing} />  {/* Renders immediately */}

      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews listingId={id} />          {/* Streams in when ready */}
      </Suspense>

      <Suspense fallback={<SimilarSkeleton />}>
        <SimilarListings listingId={id} />  {/* Streams in when ready */}
      </Suspense>
    </div>
  )
}

// Reviews.tsx — Server Component that fetches its own data
async function Reviews({ listingId }: { listingId: string }) {
  const reviews = await getReviews(listingId)  // Fetches independently
  return <ReviewList reviews={reviews} />
}
```

## Server Actions for Mutations

```tsx
// Server Action — runs on server, no API route needed
// actions.ts
'use server'

export async function toggleLike(listingId: string) {
  const session = await getSession()
  if (!session) throw new Error('Unauthorized')

  await db.likes.toggle({ listingId, userId: session.userId })
  revalidatePath(`/listings/${listingId}`)
}

// Client Component using the action
'use client'
import { toggleLike } from './actions'

export function LikeButton({ listingId }: { listingId: string }) {
  const [isPending, startTransition] = useTransition()

  return (
    <button
      disabled={isPending}
      onClick={() => startTransition(() => toggleLike(listingId))}
    >
      {isPending ? 'Saving...' : 'Like'}
    </button>
  )
}
```

## Hydration Mismatches Cost Time

Hydration reuses the server HTML. That only works when the first client render produces the same output. When it does not, React re-renders that tree on the client instead (React 19 logs that the tree "will be regenerated on the client"). The server work for it is wasted, and the client pays a second render before the page is interactive. react.dev calls a slowdown the best case. In the worst case, event handlers attach to the wrong elements. React does not patch mismatched text, and attribute fixes are not guaranteed.

How much of the tree is re-rendered is not spelled out in the docs. Treat every mismatch as a bug, not a warning to silence.

Common causes: `Date` and locale formatting, `Math.random()`, `typeof window` branches in render, and reading `localStorage` or `window` during render.

```tsx
// BAD: the server and the browser are in different time zones,
// so the text differs and React redoes this tree on the client
'use client'
export function LocalTime({ iso }: { iso: string }) {
  return <time dateTime={iso}>{new Date(iso).toLocaleTimeString()}</time>
}

// GOOD: the first client render matches the server. The local time fills in after hydration.
'use client'
import { useEffect, useState } from 'react'

export function LocalTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState<string | null>(null)
  useEffect(() => {
    setLabel(new Date(iso).toLocaleTimeString())
  }, [iso])
  return <time dateTime={iso} className="inline-block min-w-20">{label ?? ' '}</time>
}
```

The two-pass fix has its own cost: the component renders twice, and the content changes right after hydration. Reserve the space so the swap does not shift layout. Use it only for the parts that must differ. The `recommended` lint preset reports that `setLabel` call as `react-hooks/set-state-in-effect`. Disable the rule on that line with a reason, or use `browser()` below. `suppressHydrationWarning` silences one element, one level deep, for unavoidable text such as a timestamp. React still does not patch that text.

On React 19.3 and later, a Client Component that cannot render on the server can call `use(browser())` (import `browser` from `react-dom`). The server leaves the nearest `<Suspense>` fallback in the HTML, and the browser renders the component after hydration, so there is no mismatch. It must sit inside a `<Suspense>` boundary, or the server render fails. React does not report it through `onError` or `onRecoverableError`.

```tsx
'use client'
import { use } from 'react'
import { browser } from 'react-dom'

// Render inside <Suspense fallback={<span className="inline-block min-w-20" />}>
export function LocalTime({ iso }: { iso: string }) {
  use(browser())
  return <time dateTime={iso}>{new Date(iso).toLocaleTimeString()}</time>
}
```

Sources: [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), [React 19 release notes, hydration errors](https://react.dev/blog/2024/12/05/react-19), [browser](https://react.dev/reference/react-dom/browser).

## Common Mistakes

```tsx
// WRONG — 'use server' is for Server Functions/Actions, NOT Server Components
'use server'  // This means "this is a server function callable from the client"
export default function Page() { ... }

// RIGHT — Server Components need NO directive (they're the default)
export default function Page() { ... }

// WRONG — importing a Server Component into a Client Component
'use client'
import ServerThing from './ServerThing'  // This becomes a Client Component!

// RIGHT — pass Server Components as children
<ClientWrapper>
  <ServerThing />  {/* Stays a Server Component */}
</ClientWrapper>
```
