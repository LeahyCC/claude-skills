# GEO — Generative Engine Optimization

GEO is about making your content citable by AI search engines (ChatGPT, Perplexity, Google AI Overviews, Claude). It's distinct from traditional SEO — ranking on a search page vs. being cited in an AI response.

## Contents

- [How AI Search Engines Work](#how-ai-search-engines-work)
- [llms.txt](#llmstxt)
- [Content Structure for AI Citation](#content-structure-for-ai-citation)
- [Robots.txt for GEO](#robotstxt-for-geo)
- [Structured Data for GEO](#structured-data-for-geo)
- [Monitoring AI Citations](#monitoring-ai-citations)

## How AI Search Engines Work

```
User query
    ↓
Query decomposition (AI breaks into sub-queries)
    ↓
Web search + retrieval (each sub-query searched separately)
    ↓
Source evaluation (relevance, authority, recency)
    ↓
Synthesis (combine sources into unified answer)
    ↓
Citation (link to sources used)
```

**Key differences from a classic results page:**
- A citation is the outcome people are chasing. There is no public rank for it.
- Clear structure is easier to quote than a buried answer.
- Third-party mentions on other cited sites show up in selection.

## llms.txt

A proposal ([llmstxt.org](https://llmstxt.org)) for helping some AI tools understand your site. Google Search does not use `llms.txt`, including AI Overviews and AI Mode, and the file neither helps nor hurts visibility there. Do not treat it as a ranking or citation requirement. Keep one only if another tool you care about reads it.

The proposal requires only an H1 with the site name. A blockquote summary, free text, and H2 sections holding `[name](url): notes` link lists follow, in that order.

```markdown
# Carzilly

> Buy and sell cars with confidence. Browse thousands of listings from dealers and private sellers.

## Main Pages

- [Home](https://carzilly.com/): Search and browse vehicle listings
- [Search](https://carzilly.com/search): Advanced vehicle search with filters
- [About](https://carzilly.com/about): About Carzilly and our mission

## Resources

- [FAQ](https://carzilly.com/faq): Frequently asked questions about buying and selling
- [Blog](https://carzilly.com/blog): Car buying guides and market insights

## More

- [Terms](https://carzilly.com/terms): Terms of service
- [Privacy](https://carzilly.com/privacy): Privacy policy
- [Contact](https://carzilly.com/contact): Contact information
```

### Serving llms.txt in Next.js

```tsx
// app/llms.txt/route.ts
export async function GET() {
  const content = `# Carzilly

> Buy and sell cars with confidence. Browse thousands of listings from dealers and private sellers.

## Main Pages

- [Home](https://carzilly.com/): Search and browse vehicle listings
- [Search](https://carzilly.com/search): Advanced vehicle search with filters
- [About](https://carzilly.com/about): About Carzilly and our mission

## Resources

- [FAQ](https://carzilly.com/faq): Frequently asked questions
- [Blog](https://carzilly.com/blog): Car buying guides and market insights
`

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
```

### llms-full.txt

The proposal does not define this file. It is a convention some documentation sites follow, with the full text in one place:

```tsx
// app/llms-full.txt/route.ts
export async function GET() {
  // Include full page content, API documentation, etc.
  const content = `# Carzilly — Full Reference

> Complete reference for AI systems...

## API

- [Search API](https://carzilly.com/api/docs): REST API for vehicle search
  - GET /api/listings?make=BMW&year=2024
  - Supports filtering by make, model, year, price, mileage, location

## Content Categories

### Buying Guides
- [How to Buy a Used Car](https://carzilly.com/blog/how-to-buy-used-car): Step-by-step guide...
`

  return new Response(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
```

## Content Structure for AI Citation

### What Gets Cited

Google says you do not need to split content into chunks or write in a special way for its AI features. Treat this list as clear writing, not as a requirement:

```
1. DIRECTLY ANSWERING a question
   "The average price of a used BMW M4 in 2024 is $52,000"
   NOT: "Prices vary depending on many factors..."

2. STRUCTURED with clear hierarchy
   H1 → H2 → H3, one topic per section

3. USING LISTS for scannable information
   - Bullet points for a set of facts
   - Numbered lists for sequential processes

4. ATTRIBUTED with sources
   "According to Kelley Blue Book, the 2024 M4 retains 85% of its value..."

5. DATED
   Show a published date and a last-updated date when the page has them. There is no official age cutoff.

6. FIRST-HAND (original data, case studies)
   "We analyzed 10,000 listings and found..."
```

### Content Formatting Patterns

```tsx
// GOOD — direct answer first, then context
<h2>How much does a BMW M4 cost?</h2>
<p>
  A new 2024 BMW M4 starts at $76,000 MSRP. Used models
  range from $45,000 to $65,000 depending on mileage and condition.
</p>

// BAD — buries the answer
<h2>BMW M4 Pricing</h2>
<p>
  The BMW M4 is a popular sports car that has been in production
  since 2014. There are many factors that affect pricing including...
  [3 paragraphs later] ...prices range from $45,000 to $76,000.
</p>
```

## Robots.txt for GEO

The default `robots.ts` is in [Crawlability](./crawlability.md): search crawlers allowed, training crawlers allowed. This block is the training opt-out. Disallow does not remove you from search.

```tsx
// Training opt-out. Not the default. See crawlability.md.
{ userAgent: 'GPTBot', disallow: '/' },
{ userAgent: 'ClaudeBot', disallow: '/' },
{ userAgent: 'Google-Extended', disallow: '/' }, // Not AI Overviews or AI Mode. See crawlability.md.
{ userAgent: 'CCBot', disallow: '/' },
```

## Structured Data for GEO

Google says structured data is not required for its generative AI features. Visible, plain content comes first. Markup still helps other systems and classic results:

```tsx
// Not a Google rich result as of May 2026. Visible Q&A on the page is the useful part.
const faqData = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(faq => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
}

// Entity data helps AI understand your brand
const orgData = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Carzilly',
  description: 'Online car marketplace for buying and selling vehicles',
  foundingDate: '2024',
  url: 'https://carzilly.com',
  // sameAs links help AI connect your entity across the web
  sameAs: [
    'https://twitter.com/carzilly',
    'https://www.linkedin.com/company/carzilly',
    'https://en.wikipedia.org/wiki/Carzilly',  // If applicable
  ],
}
```

## Monitoring AI Citations

Search Console has generative AI performance reports with impressions, clicks and CTR, and its Insights report is adding AI query groups. See [Google's AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Bing Webmaster Tools has an AI Performance report (preview) that shows which pages Copilot and Bing's AI answers cite. See [Bing's announcement](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/). For the other engines, you can track:

1. **Referrer headers** from AI search engines
2. **Traffic from** `chatgpt.com`, `perplexity.ai`, `gemini.google.com`
3. **Brand mentions** via Google Alerts and social listening
4. **Manual testing** — search for your topics in ChatGPT, Perplexity, and Google AI Overview
