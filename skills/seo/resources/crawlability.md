# Crawlability — Sitemaps & Robots

## Contents

- [robots.ts](#robotsts)
- [sitemap.ts](#sitemapts)
- [Internal Linking](#internal-linking)
- [URL Structure](#url-structure)

## robots.ts

Controls which URLs a crawler may fetch. It does not keep a page out of Google. Use `robots: { index: false }` for that, and do not Disallow the same URL. A disallowed URL can still appear, and Google cannot see a noindex tag it was not allowed to crawl.

```tsx
// app/robots.ts
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
      // A crawler obeys only the group that names it and ignores '*', so repeat the shared disallow in every group.
      // Search crawlers. Blocking one of these removes you from that product's search, or lowers how often you show up.
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: ['/api/'] },
      { userAgent: 'Claude-SearchBot', allow: '/', disallow: ['/api/'] },
      { userAgent: 'PerplexityBot', allow: '/', disallow: ['/api/'] },
      // Training. Allow is the default. Disallow is the opt-out, and it does not remove you from search.
      { userAgent: 'GPTBot', allow: '/', disallow: ['/api/'] },
      { userAgent: 'ClaudeBot', allow: '/', disallow: ['/api/'] },
      {
        userAgent: 'Google-Extended',
        allow: '/', // Training and grounding in Google AI products outside Search. Not Search, AI Overviews or AI Mode.
        disallow: ['/api/'],
      },
    ],
    sitemap: 'https://example.com/sitemap.xml',
  }
}
```

### AI Crawler User Agents

| User Agent | Service | Purpose |
|------------|---------|---------|
| `OAI-SearchBot` | OpenAI | ChatGPT search. Blocking this keeps you out of ChatGPT search answers. |
| `GPTBot` | OpenAI | Training. Independent of search. |
| `ChatGPT-User` | OpenAI | User-triggered fetch. Does not decide Search inclusion. robots.txt may not apply. |
| `Googlebot` | Google | Search, including AI Overviews |
| `Google-Extended` | Google | Standalone robots.txt token, no user agent string. Controls training and grounding in Google generative AI products outside Search. Does not affect Search inclusion or ranking. |
| `Claude-SearchBot` | Anthropic | Claude search index |
| `ClaudeBot` | Anthropic | Training |
| `Claude-User` | Anthropic | User-triggered fetch. Follows robots.txt. |
| `PerplexityBot` | Perplexity | Search results. Not used for training. |
| `Perplexity-User` | Perplexity | User-triggered fetch. Generally ignores robots.txt. |
| `CCBot` | Common Crawl | Open dataset (used by many AI systems) |

**Search and training are separate rules.** Allow `OAI-SearchBot`, `Claude-SearchBot`, and `PerplexityBot` if you want citations. Disallow `GPTBot`, `ClaudeBot`, or `Google-Extended` on its own if you want out of training. `ChatGPT-User` and `Perplexity-User` are user fetches, and robots.txt may not apply to them.

**One training opt-out for many vendors is on its way.** Disallow under the token `__usage_ai-training` states "no AI training" for a path. Anthropic started honoring it in October 2026, and Google aims to in 2027. A group that names `ClaudeBot` or `Google-Extended` wins over it, so an `allow` there cancels it, and `*` does not count as setting it. It is one author's Internet-Draft, not an IETF standard, so keep the named rules too. Sources: [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Google](https://developers.google.com/search/blog/2026/10/ai-training-control), [draft](https://datatracker.ietf.org/doc/draft-kelley-aipref-training-preference-signal/).

**AI Overviews and AI Mode are not controlled by `Google-Extended`.** A page appears there only if it is indexed and eligible to show with a snippet, so `nosnippet`, `max-snippet` and `data-nosnippet` limit it. The Search generative AI control in Search Console is the opt-out for grounding in those features. Sources: [Google-Extended](https://developers.google.com/crawling/docs/google-extended), [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## sitemap.ts

### Basic Sitemap

Google ignores `priority` and `changefreq`. `lastModified` only helps when it is the real modification time. Do not stamp `new Date()` on every build.

```tsx
// app/sitemap.ts
import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://example.com',
      lastModified: '2026-03-01',
    },
    {
      url: 'https://example.com/about',
      lastModified: '2025-11-12',
    },
  ]
}
```

### Dynamic Sitemap (Database-Driven)

```tsx
// app/sitemap.ts
import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'

// Without this the sitemap is built once, and new rows are missing until the next deploy.
// With cacheComponents on, use 'use cache' and cacheLife() inside the function instead.
export const revalidate = 3600

// Next writes these strings into the XML unescaped, and one bare & or < makes the whole file invalid.
// An & already written as &amp; stays as it is.
const xmlUrl = (url: string) =>
  url.replace(/&(?!amp;)/g, '&amp;').replace(/[<>"]/g, encodeURIComponent)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: 'https://example.com', lastModified: '2026-03-01' },
    { url: 'https://example.com/about', lastModified: '2025-11-12' },
    { url: 'https://example.com/contact', lastModified: '2025-11-12' },
  ]

  // Dynamic pages from database
  const listings = await db.listings.findMany({
    select: { id: true, updatedAt: true, images: true },
    where: { status: 'active' },
  })

  const listingPages: MetadataRoute.Sitemap = listings.map((listing) => ({
    url: `https://example.com/listings/${listing.id}`,
    lastModified: listing.updatedAt,
    images: listing.images?.map(xmlUrl),  // Absolute image URLs. Wrap url and alternates too if they can hold & or <.
  }))

  return [...staticPages, ...listingPages]
}
```

### Multiple Sitemaps (Large Sites)

Google limits sitemaps to 50,000 URLs. For larger sites, split into multiple files:

```tsx
// app/sitemap.ts
import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'

export const revalidate = 3600

// This function tells Next.js how many sitemaps to generate
export async function generateSitemaps() {
  const totalListings = await db.listings.count()
  const sitemapsNeeded = Math.ceil(totalListings / 50000)

  return Array.from({ length: sitemapsNeeded }, (_, i) => ({ id: i }))
}

// Next 16: id is a Promise<string>
export default async function sitemap(props: {
  id: Promise<string>
}): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id)
  const listings = await db.listings.findMany({
    select: { id: true, updatedAt: true },
    skip: id * 50000,
    take: 50000,
    orderBy: { id: 'asc' },
  })

  return listings.map((listing) => ({
    url: `https://example.com/listings/${listing.id}`,
    lastModified: listing.updatedAt,
  }))
}
// app/sitemap.ts serves /sitemap/0.xml, /sitemap/1.xml, and so on.
```

Next does not create an index, so `/sitemap.xml` is now a 404. List every file in `robots.ts` instead:

```tsx
// app/robots.ts
import type { MetadataRoute } from 'next'
import { generateSitemaps } from './sitemap'

export const revalidate = 3600

export default async function robots(): Promise<MetadataRoute.Robots> {
  const sitemaps = await generateSitemaps()
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }], // Plus the groups above.
    sitemap: sitemaps.map(({ id }) => `https://example.com/sitemap/${id}.xml`),
  }
}
```

### Sitemap with i18n

Google needs every language version to list itself and all the others, so the set of alternates is identical on every version's entry. A sitemap entry that lists only the other languages is incomplete, and if two pages do not point at each other the tags are ignored.

```tsx
const aboutAlternates = {
  languages: {
    en: 'https://example.com/about',
    es: 'https://example.com/es/about',
    fr: 'https://example.com/fr/about',
    'x-default': 'https://example.com/about', // Fallback for any other language
  },
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://example.com/about', lastModified: '2025-11-12', alternates: aboutAlternates },
    { url: 'https://example.com/es/about', lastModified: '2025-11-12', alternates: aboutAlternates },
    { url: 'https://example.com/fr/about', lastModified: '2025-11-12', alternates: aboutAlternates },
  ]
}
```

Values are an ISO 639-1 language code with an optional ISO 3166-1 Alpha 2 region (`en`, `en-GB`). You can also name the script with an ISO 15924 code (`zh-Hant`, `zh-Hans`). A bare country code or a code such as `es-419` is not supported. URLs must be fully qualified (`https://...`). HTML `<link>` tags, a `Link` header and a sitemap are equivalent to Google, so pick one. Google does not use hreflang or the `lang` attribute to detect a page's language. Source: [Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions).

## Internal Linking

Internal links help Google discover pages and understand site structure:

```tsx
// GOOD — descriptive anchor text
<Link href="/listings/2024-bmw-m4">2024 BMW M4 Competition</Link>

// BAD — non-descriptive
<Link href="/listings/2024-bmw-m4">Click here</Link>
<Link href="/listings/2024-bmw-m4">Read more</Link>

// GOOD — breadcrumb navigation (also helps structured data)
<nav aria-label="Breadcrumb">
  <ol className="flex gap-2 text-sm text-muted-foreground">
    <li><Link href="/">Home</Link></li>
    <li>/</li>
    <li><Link href="/listings">Listings</Link></li>
    <li>/</li>
    <li aria-current="page">2024 BMW M4</li>
  </ol>
</nav>
```

## URL Structure

```
GOOD — descriptive, hierarchical:
/listings/2024-bmw-m4-competition
/blog/how-to-buy-used-car
/search?make=bmw&model=m4

BAD — opaque IDs, flat:
/listings/abc123def456
/page?id=42
/content/1234
```

- Use hyphens, not underscores (`used-cars` not `used_cars`)
- Lowercase only
- Keep URLs short and descriptive
- Use hierarchy that matches site structure
- Avoid query parameters for indexable content when possible
