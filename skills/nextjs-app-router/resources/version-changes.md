# Version-aware upgrades

Choose the intended target version before running install commands or codemods. Inspect the lockfile, Node/runtime constraints, React compatibility, custom bundler config and deployment adapter. A bug fix does not authorize a major upgrade or experimental feature adoption.

## Next.js 15 to 16 decisions

| Surface | Change / action |
| --- | --- |
| Request APIs | Await params, page searchParams, cookies, headers and draftMode; 15 introduced async APIs with temporary sync compatibility, 16 removes sync access. 16 also makes `params` and `id` promises in `opengraph-image`, `twitter-image`, `icon` and `apple-icon` functions, and `id` in `sitemap` functions (`generateImageMetadata` still gets plain params). Old code with hand-written sync types can still type-check and build, then read `undefined`, `NaN` or `[object Promise]`, so search for it |
| Runtime baseline | Next 16 requires Node >=20.9 and TS >=5.1; these minimums are not a recommendation to run an unsupported Node release |
| Bundler | Turbopack default for dev/build; inspect custom webpack config and choose migration or supported --webpack option. Next.js 17 is set to remove webpack |
| Middleware | Deprecated convention renamed to proxy; Proxy is Node-only, so don't blindly rename an Edge integration |
| Lint | next lint removed; next build no longer runs lint; use the project's ESLint/Biome command separately |
| Runtime config / AMP | Removed legacy runtime config and AMP surfaces require alternatives |
| Cache Components | Opt-in, not a required step for every upgrade; replaces earlier experimental useCache/dynamicIO flags |
| Tag invalidation | updateTag added for action read-your-writes; one-argument revalidateTag deprecated; preserve immediate vs stale semantics |
| Images | priority deprecated in favor of preload; review defaults and permitted local/remote URLs |
| Slots | Named slots that can be unmatched need `default.js` or the build fails. From 16.4 matching is strict: a URL with a page in one slot needs a page or `default.js` in every sibling slot, `children` included. Before 16.4, a slot inside a catch-all or under a parent with no child routes builds and gives a 404 instead; review direct-load behavior |

Codemods help but are code changes: run in a clean/recoverable checkout, target a deliberate release and review the diff. Current official upgrade docs show canary tooling and latest package examples; do not execute those silently for a maintenance task targeting an earlier version. Follow the selected target's guide and inspect remaining migration markers/type errors. The async Request API codemod is a separate step when sync access remains.

## Minor versions matter

- Next.js 16.2+ bundles version-matched docs under `node_modules/next/dist/docs/`; resolve them from the affected app. 16.3+ `next dev` maintains an `AGENTS.md` block pointing at them (16.3 and 16.4 only when a coding agent runs it, 16.5 always; `agentRules: false` to stop it).
- Error recovery: 16.2 adds experimental `unstable_retry` and `unstable_catchError`, 16.3 stabilizes `retry` and `catchError`. Earlier supported versions use `reset` with different refetch behavior. See [errors](error-handling.md).
- Cache Components: 16.3 adds the `partialPrefetching` option (set it explicitly when the flag is on); 16.4 ships React 19.3, recommends Cache Components, enables it in new `create-next-app` projects and adds the `ensureStatic` segment export; 16.5 adds `<Link prefetch="navigation">` and cross-deployment reuse for `'use cache: remote'`. Use only options supported by the installed minor; plan cache migration separately. Existing fetch and unstable_cache caching need not be rewritten just to enable Cache Components.
- Next.js 16 becomes LTS when 17 ships, with critical fixes and security updates for at least 18 months after that. Staying on 16 is a valid choice; keep it on the latest patch.
- Security floor: 16.5.2 (or 15.5.31 on 15) fixes the proxy auth bypass, `distDir` key exposure, streaming HEAD and image optimizer denial of service, `Link` prefetch XSS, the Turbopack font certificate issue and, on Vercel, platform credentials leaking when a Server Action redirects to a route of the same app that redirects to an outside host; 16.4.5 fixed the `'use cache'` key and fallback shell bugs. Below 16.4.1 (or 15.5.28 on 15) there are published critical remote code execution bugs: `'use cache'` functions that return typed arrays (16 only), image optimization, `next/og` `ImageResponse` (16.2.0 to 16.3.5), Windows-hosted servers (before 16.3.3 or 15.5.24) and React Server Components (before 16.0.7 or 15.5.7). Tell the user even when the task is not an upgrade. Check the [advisory list](https://github.com/vercel/next.js/security/advisories) before picking a target patch.
- New or experimental APIs in current docs are not universal defaults for “Next.js 16.” Check version history, project config and deployment support; keep unsupported-feature advice out of ordinary fixes.

For Cache Components adoption, remove or migrate incompatible route segment exports per the official migration guide, place runtime work under Suspense and check metadata separately. `generateStaticParams` requirements differ by mode. Don't invent placeholder params merely to make a build pass without explaining weakened validation.

## Verify the upgrade

Run dependency resolution/typecheck, explicit lint and production build using the project's package manager. Exercise request APIs, static/runtime data, invalidation, proxy matchers, slots, image config and direct action/API authorization. Record the actual target and checks, not “latest verified.” Pages to App migration remains a separate [workflow](migration.md).

Sources: [Next 16 upgrade](https://nextjs.org/docs/app/guides/upgrading/version-16), [16.3](https://nextjs.org/blog/next-16-3), [16.4](https://nextjs.org/blog/next-16-4), [16.5](https://nextjs.org/blog/next-16-5) and [webpack deprecation](https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack) posts, [AI agent/version-matched docs](https://nextjs.org/docs/app/guides/ai-agents), [error version history](https://nextjs.org/docs/app/api-reference/file-conventions/error), [Cache Components config](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents), [cache migration](https://nextjs.org/docs/app/guides/migrating-to-cache-components). Scope/dates: [ledger](../SOURCES.md).
