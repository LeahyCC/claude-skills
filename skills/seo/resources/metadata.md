# Metadata

## Contents

- [Setup: Root Layout](#setup-root-layout)
- [Nested Fields Are Replaced, Not Merged](#nested-fields-are-replaced-not-merged)
- [Static Metadata (Simple Pages)](#static-metadata-simple-pages)
- [Dynamic Metadata (Data-Driven Pages)](#dynamic-metadata-data-driven-pages)
- [Client Component Pages](#client-component-pages)
- [Noindex Pages](#noindex-pages)
- [Canonical URLs](#canonical-urls)
- [File-Based Metadata](#file-based-metadata)
- [Common Mistakes](#common-mistakes)

## Setup: Root Layout

Every Next.js app should configure metadata in the root layout:

```tsx
// app/layout.tsx
import type { Metadata } from 'next'
import { sharedOpenGraph } from '@/lib/shared-metadata' // Defined below

export const metadata: Metadata = {
  metadataBase: new URL('https://example.com'),  // Base for relative URLs in metadata fields
  title: {
    default: 'My App — Tagline',     // Fallback for pages without title
    template: '%s | My App',          // Template for child pages
  },
  description: 'One-sentence description of what the app does.',
  openGraph: sharedOpenGraph,  // Type, site name and locale only. A title here would show on every page.
  twitter: {
    card: 'summary_large_image',
    creator: '@handle',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
    // yandex: '...',
    // yahoo: '...',
  },
}
```

### Title Templates

```tsx
// Root layout: template: '%s | My App'
// Child page:  title: 'About'
// Result:      <title>About | My App</title>

// Override template with absolute:
export const metadata: Metadata = {
  title: {
    absolute: 'Custom Title Without Template',  // Ignores parent template
  },
}
```

## Nested Fields Are Replaced, Not Merged

A page that sets `openGraph`, `twitter`, `robots` or `alternates` replaces the layout's whole object. An `openGraph` with only a title drops the layout's `type`, `siteName` and `locale`. Leave the field out to inherit the layout's object. Next then fills `og:title` and `og:description` from the page, but only if the layout sets `openGraph` without them. So keep `title` and `description` out of every layout's `openGraph` and `twitter`, or each page shares under the layout's title. If no layout sets `openGraph`, the page gets no `og:title`. When a page needs its own value, spread the shared ones:

```tsx
// lib/shared-metadata.ts
export const sharedOpenGraph = {
  type: 'website',
  siteName: 'My App',
  locale: 'en_US',
} as const
```

Source: [Merging](https://nextjs.org/docs/app/api-reference/functions/generate-metadata#merging).

## Static Metadata (Simple Pages)

For pages where metadata is known at build time:

```tsx
// app/about/page.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about our team, mission, and values.',
  // No openGraph here: og:title and og:description come from the two fields above,
  // as long as no layout sets openGraph.title or openGraph.description.
}

export default function AboutPage() {
  return <main>...</main>
}
```

## Dynamic Metadata (Data-Driven Pages)

For pages where metadata depends on fetched data:

```tsx
// app/listings/[id]/page.tsx
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getListing } from '@/lib/db'
import { sharedOpenGraph } from '@/lib/shared-metadata'

// Memoize the fetch — prevents duplicate calls between generateMetadata and page
const getCachedListing = cache(async (id: string) => {
  return getListing(id)
})

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params
  const listing = await getCachedListing(id)

  if (!listing) {
    return { title: 'Listing Not Found' }
  }

  const title = `${listing.year} ${listing.make} ${listing.model}`
  // Skip what is missing, or the tag says "undefined miles".
  const description = [
    title,
    listing.price != null && `$${listing.price.toLocaleString()}`,
    listing.mileage != null && `${listing.mileage.toLocaleString()} miles`,
    listing.dealership_name,
  ].filter(Boolean).join(', ')

  return {
    title,
    description,
    openGraph: {
      ...sharedOpenGraph,
      title,
      description,
      // Without a photo, leave the key out so opengraph-image.tsx still applies. [] and undefined both remove it.
      // Add width and height only if you know the photo's real size.
      ...(listing.images?.[0] ? { images: [listing.images[0]] } : {}),
    },
    alternates: {
      canonical: `/listings/${id}`,  // Resolved against metadataBase
    },
  }
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const listing = await getCachedListing(id)  // Same cache — no duplicate fetch
  if (!listing) notFound()  // Adds noindex, and a 404 unless loading.tsx or Suspense already started the response as a 200.
  // ...
}
```

## Client Component Pages

Client components (`'use client'`) cannot export metadata. Use a layout file:

```tsx
// app/favorites/layout.tsx (Server Component)
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Favorites',
  description: 'Your saved listings.',
}

export default function FavoritesLayout({ children }: { children: React.ReactNode }) {
  return children
}

// app/favorites/page.tsx (Client Component)
'use client'
export default function FavoritesPage() {
  // ... client-side logic
}
```

## Noindex Pages

Pages that should NOT appear in search results:

```tsx
// app/dashboard/layout.tsx
export const metadata: Metadata = {
  title: 'Dashboard',
  robots: {
    index: false,
    follow: false,
  },
}

// Auth pages
// app/(auth)/login/layout.tsx
export const metadata: Metadata = {
  title: 'Sign In',
  robots: { index: false },
}
```

## Canonical URLs

Prevent duplicate content issues when the same page is accessible at multiple URLs:

```tsx
export const metadata: Metadata = {
  alternates: {
    canonical: '/products/widget',  // Resolved against metadataBase
    // Every version lists itself and all the others, and the same set goes on each version.
    // Next resolves these against metadataBase. Google needs fully qualified URLs in the output.
    languages: {
      'en-US': '/en-us/products/widget',
      'es-ES': '/es/productos/widget',
      'x-default': '/en-us/products/widget',  // Fallback for any other language
    },
  },
}
```

Alternates that do not link back to each other are ignored. See [Sitemap with i18n](./crawlability.md#sitemap-with-i18n) for the rules on language codes.

### When to Set Canonical

- Query parameters that do not change the content (e.g., `/listings?utm_source=x` → canonical `/listings`). For filtered or sorted lists you do not want indexed, Google recommends noindex or a robots.txt rule. A canonical to the unfiltered list also works but is less effective over time. Sources: [Pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading), [Faceted navigation](https://developers.google.com/crawling/docs/faceted-navigation)
- Pages accessible with/without trailing slash
- HTTP/HTTPS variants (handle with redirect, not canonical)
- Paginated content: each page canonicals to itself. Do not point page 2 at page 1. Google ignores rel prev/next.

## File-Based Metadata

### Favicon and Icons

```
app/
├── favicon.ico         → <link rel="icon" href="/favicon.ico">
├── icon.png            → <link rel="icon" type="image/png" href="/icon.png">
├── icon.svg            → <link rel="icon" type="image/svg+xml">
└── apple-icon.png      → <link rel="apple-touch-icon">
```

### Per-Route OG Images

```
app/
├── opengraph-image.png    → Default OG image
├── twitter-image.png      → Twitter card image
└── blog/
    └── [slug]/
        └── opengraph-image.tsx  → Dynamic OG image per post
```

## Common Mistakes

```tsx
// WRONG — meta keywords (Google ignores since 2009)
export const metadata: Metadata = {
  keywords: ['cars', 'buy', 'sell'],  // Useless — remove
}

// WRONG — same title on every page (use title.template)
export const metadata: Metadata = {
  title: 'My App',  // Every page says "My App" — bad for SEO
}

// WRONG — description that does not summarize the page
// Google fits the snippet to the result. There is no character cutoff in the docs.
export const metadata: Metadata = {
  description: 'A very long description that goes on and on and includes every possible keyword...',
}

// WRONG: missing metadataBase
// Relative URL fields stay relative, and social images fall back to a default origin with a build warning.
// Absolute URLs ignore metadataBase. Set it once in the root layout.

// WRONG — no data memoization (fetches data twice)
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await fetchData(id)  // Fetch 1
  return { title: data.title }
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await fetchData(id)  // Fetch 2 (duplicate unless fetchData uses fetch() or cache())
  return <div>{data.title}</div>
}

// RIGHT — memoized with cache()
const getData = cache(async (id: string) => fetchData(id))
```
