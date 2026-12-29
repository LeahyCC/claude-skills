# seo

Production-ready SEO and GEO (Generative Engine Optimization) for Next.js — the first skill that generates actual code, not just audits.

## Install

```bash
npx skills add LeahyCC/claude-skills@seo
```

Or inside Claude Code:

```text
/plugin install seo --marketplace LeahyCC/claude-skills
```

## What It Does

Claude loads this skill when a request involves search metadata, sitemaps, robots.txt, structured data, OG images, llms.txt or Core Web Vitals in a Next.js app. It gives SEO implementation guidance with production Next.js code. It covers both traditional search engines (Google) and AI search engines (ChatGPT, Perplexity, Google AI Overviews).

## What's Different

Every existing SEO skill tells you what's wrong. This one generates the code to fix it:

- **Implementation-first** — production `generateMetadata`, `sitemap.ts`, `robots.ts`, JSON-LD components
- **Anti-myth enforcement**: Google's docs, not folklore. Meta keywords do nothing, there is no E-E-A-T score to add, and there is no minimum word count.
- **GEO-aware** — llms.txt generation, AI crawler management, citation-optimized content patterns
- **INP-aware** — references the correct Core Web Vital (INP replaced FID in March 2024)

## Coverage

| Resource | Topics |
|----------|--------|
| [metadata.md](./resources/metadata.md) | Static/dynamic metadata, title templates, metadataBase, canonical URLs, noindex |
| [crawlability.md](./resources/crawlability.md) | robots.ts with AI crawlers, dynamic sitemaps, multiple sitemaps, i18n, internal linking |
| [structured-data.md](./resources/structured-data.md) | JSON-LD components: Organization, Product, Article, BreadcrumbList, LocalBusiness, FAQ |
| [og-images.md](./resources/og-images.md) | Dynamic OG images via ImageResponse, custom fonts, per-route images |
| [geo.md](./resources/geo.md) | llms.txt, AI crawler management, content structure for citations, entity optimization |
| [performance.md](./resources/performance.md) | LCP/INP/CLS fixes for SEO ranking, web-vitals monitoring, Lighthouse |

## Verified Against

- [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
- [Google Structured Data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)
- [Next.js Metadata API](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Web Vitals Specification](https://web.dev/articles/vitals)
- [Google Search Central updates](https://developers.google.com/search/updates)
- [llmstxt.org](https://llmstxt.org/)

Every section was last checked on 2026-12-29, when the code samples were also built and run. Per-section results and sources are in [SOURCES.md](SOURCES.md).

## License

[MIT](../../LICENSE)
