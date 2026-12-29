# OG Images

Open Graph images appear when your page is shared on social media, messaging apps, and search results. They significantly impact click-through rates.

## Contents

- [Static OG Images (File-Based)](#static-og-images-file-based)
- [Dynamic OG Images (Generated)](#dynamic-og-images-generated)
- [OG Image via Metadata Export](#og-image-via-metadata-export)
- [Image Specifications](#image-specifications)
- [Testing](#testing)

## Static OG Images (File-Based)

Place image files in your route directory:

```
app/
├── opengraph-image.png     → Default OG image (1200x630)
├── twitter-image.png       → Twitter card image (1200x630)
├── blog/
│   └── [slug]/
│       └── opengraph-image.png  → Per-route override
```

Next.js automatically generates the correct `<meta>` tags: `og:image`, plus `og:image:type`, `og:image:width` and `og:image:height`, and `og:image:alt` when you export `alt` (or add `opengraph-image.alt.txt` next to an image file).
```html
<meta property="og:image" content="https://example.com/opengraph-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
```

Files over 8 MB (`opengraph-image`) or 5 MB (`twitter-image`) fail the build. An `openGraph.images` field in a page's metadata overrides the file. Generated images are not allowed in catch-all segments.

## Dynamic OG Images (Generated)

Generate images on-the-fly using `ImageResponse`:

```tsx
// app/blog/[slug]/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { getPost } from '@/lib/db'

export const alt = 'Blog post cover'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound() // The image has its own URL, so it needs its own 404.

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          width: '100%',
          height: '100%',
          padding: 60,
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 28, color: '#818cf8', marginBottom: 16 }}>
          My Blog
        </div>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>
          {post.title}
        </div>
        <div style={{ fontSize: 24, color: '#94a3b8', marginTop: 24 }}>
          {`${post.author.name} · ${new Date(post.publishedAt).toLocaleDateString()}`}
        </div>
      </div>
    ),
    { ...size }
  )
}
```

`ImageResponse` supports flexbox and a subset of CSS. `display: grid` does not work. A `<div>` whose child is anything but one string needs `display: 'flex'`, or the image fails to render. `{a} {b}` is three children and `{2024}` is a number, so pass one template string. The whole bundle (JSX, CSS, fonts, images) is limited to 500 KB, and fonts must be ttf, otf or woff.

### Product / Listing OG Image

```tsx
// app/listings/[id]/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { getListing } from '@/lib/db'

export const alt = 'Vehicle listing'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const listing = await getListing(id)
  if (!listing) notFound()

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          background: '#0f172a',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Vehicle image */}
        {listing.images?.[0] && (
          <img
            src={listing.images[0]}
            style={{ width: '50%', height: '100%', objectFit: 'cover' }}
          />
        )}

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 48, flex: 1 }}>
          <div style={{ fontSize: 24, color: '#94a3b8' }}>
            {String(listing.year)}
          </div>
          <div style={{ fontSize: 48, fontWeight: 700, marginTop: 8 }}>
            {`${listing.make} ${listing.model}`}
          </div>
          <div style={{ fontSize: 40, color: '#22c55e', marginTop: 24 }}>
            {listing.price != null ? `$${listing.price.toLocaleString()}` : 'Price on request'}
          </div>
          <div style={{ fontSize: 20, color: '#64748b', marginTop: 16 }}>
            {[
              listing.mileage != null && `${listing.mileage.toLocaleString()} miles`,
              listing.dealershipName,
            ].filter(Boolean).join(' · ')}
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
```

If a photo URL fails to load, the whole image fails with it. Leave the `<img>` out when you are not sure of the photo.

### Using Custom Fonts

```tsx
// app/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'My App'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Read from disk. fetch(new URL('./font.ttf', import.meta.url)) fails the build in the Node.js runtime.
const geistBold = await readFile(join(process.cwd(), 'assets/Geist-Bold.ttf'))

export default async function Image() {
  return new ImageResponse(
    (
      <div style={{ fontFamily: 'Geist', fontSize: 64, fontWeight: 700 }}>
        Custom Font Title
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'Geist',
          data: geistBold,
          style: 'normal',
          weight: 700,
        },
      ],
    }
  )
}
```

## OG Image via Metadata Export

For cases where you have existing images (not generated):

```tsx
import type { Metadata } from 'next'
import { sharedOpenGraph } from '@/lib/shared-metadata' // See metadata.md

// These replace the layout's openGraph and twitter objects, so repeat the shared fields.
export const metadata: Metadata = {
  openGraph: {
    ...sharedOpenGraph,
    images: [
      {
        url: '/og-default.png',       // Resolved against metadataBase
        width: 1200,
        height: 630,
        alt: 'Site description',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    creator: '@handle',
    images: ['/twitter-default.png'],
  },
}
```

## Image Specifications

| Platform | Recommended Size | Aspect Ratio | Min Size |
|----------|-----------------|--------------|----------|
| Facebook | 1200x630 | 1.91:1 | 200x200 (600x315 for the large layout) |
| LinkedIn | 1200x627 | 1.91:1 | 1200x627 (under 401 wide shows as a thumbnail) |
| Twitter summary_large_image | 1200x630 | ~1.91:1 | 300x157 |
| Twitter summary | 240x240 | 1:1 | 144x144 |
| Google Discover | 1280x720 | 16:9 | 1200 wide and over 300,000 pixels |

One 1200x630 image meets both the Facebook and the LinkedIn minimum. For Discover, Google also asks for `max-image-preview:large` and advises against logos and text-heavy images in `og:image`. Sources: [Facebook](https://developers.facebook.com/documentation/sharing/webmasters/images), [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a521928), [Discover](https://developers.google.com/search/docs/appearance/google-discover).

## Testing

- **Facebook Sharing Debugger**: https://developers.facebook.com/tools/debug/
- **X card preview**: paste the URL into a draft post. The old public validator at cards-dev.twitter.com no longer previews cards.
- **LinkedIn Post Inspector**: https://www.linkedin.com/post-inspector/
- **opengraph.xyz**: Preview OG images across platforms
