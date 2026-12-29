# Sources

Checked 2026-12-29. When a file changes, update its row here. Check dates live in this file only. Do not copy rules back into [SKILL.md](./SKILL.md).

## Contents

- Review record, 2026-12-29: samples run
- Review record, 2026-12-17
- Sources checked
- How it was checked, 2026-12-17
- Not checked
- Earlier records

## Review record, 2026-12-29: samples run

The 2026-12-17 pass read the samples. This one ran them, with hostile and parallel input, and checked each finding a second time before changing text.

| Section | What was wrong | Now | Proof |
| --- | --- | --- | --- |
| supply-chain.md: secret scanning | `npx trufflehog` and `npx gitleaks`, one of them in the CI sample. On npm, `trufflehog` is a Reddit search tool by someone else and `gitleaks` 1.0.0 has no command. `detect` and `protect` are deprecated | Real binaries, `gitleaks git`, the official container in CI, pinned by digest | `npm view`, `npx` run in a clean container, [Gitleaks README](https://github.com/gitleaks/gitleaks), [TruffleHog README](https://github.com/trufflesecurity/trufflehog) |
| supply-chain.md: `register()` | Said a throw keeps a bad deploy off traffic. `next start` stays up and answers 500 | Catch and `process.exit(1)`. Also says a build needs the variables | Next.js 16.5.3 run |
| supply-chain.md: env schema | Only `sk_` keys passed, so a limited `rk_` key stopped the build | Both accepted | Build run, [Stripe keys](https://docs.stripe.com/keys) |
| supply-chain.md: checklist, CLI, grep | `npm ci` was said to stop a modified lockfile. `vercel env add NAME production preview` is not a documented form. The `NEXT_PUBLIC_` and hardcoded secret greps missed `.env.local`, and the second one missed `rk_` keys | Corrected, with the CLI version the new forms need. Added install scripts, which npm 12 blocks by default, and `min-release-age` | [npm config](https://docs.npmjs.com/cli/v12/using-npm/config), [Vercel env](https://vercel.com/docs/cli/env). npm 12 was run. The Vercel commands stop at login, so only their help was read |
| rate-limiting.md: login | The count was read first and spent after the check, so 60 parallel guesses all got through. Over the limit, the right password was refused and no code accepted a CAPTCHA, which is the lockout the text warns about | Spend first, clear on success, accept a solved CAPTCHA | Postgres 18 and Redis 8 run, [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) |
| rate-limiting.md: reset request | IP limit only, and a real account waited for the email to send | Also limited per email address, 3 in 15 minutes, sent in `after()` | [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), run |
| authentication.md: `getCurrentUser` | The role came from the JWT. `createSession` never puts one there, so an admin was not an admin, and a token that had one kept it after a demotion | Role read from the users row | Run, [ASVS 5.0 8.3.2](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x17-V8-Authorization.md) |
| authentication.md, and three login samples | No hash was checked for an unknown account: median 5.8 ms against 23.9 ms | `verifyPassword` checks a dummy hash: 20.6 ms against 21.1 ms | Run, Authentication sheet ("quick exit") |
| authentication.md: reset tokens | Ten parallel requests left ten live links. A short password was reported as a bad link | One upsert on a unique `userId`. Separate message | Run |
| authentication.md: backup codes | Four parallel calls left 40 live codes | Locks the user row | Run |
| data-exposure.md: pagination | With no query, `get()` gives null, coerced to 0, so the sample threw | Parses `Object.fromEntries`, answers 400 on bad input | Run on Zod 4.6.7 |
| data-exposure.md: select, error leak | `const users = ... from(users)` does not compile. The leaked message was not what Drizzle returns | Renamed. Shows the real message | `tsc`, run on drizzle-orm 0.45.4 |
| input-validation.md | The sort and `marked` samples did not compile. `{ $ne: null }` was said to match the first user, but the password still has to match. `UploadSchema` took `..` and -1 | Corrected | `tsc`, run on MongoDB 8 |
| security-headers.md: CSP hosts | The Google, Stripe and Clerk lists were missing required hosts | Copied from each vendor | [Google](https://developers.google.com/tag-platform/security/guides/csp), [Stripe](https://docs.stripe.com/security/guide), [Clerk](https://clerk.com/docs/guides/secure/best-practices/csp-headers), `@vercel/analytics` 2.0.1 source |
| security-headers.md: `__Host-` | `cookies().delete('__Host-session')` leaves the cookie in the browser | Delete with `secure` and `path` | Chromium run |
| security-headers.md, access-control.md: CORS | No `Vary: Origin` on answers that depend on `Origin` | Added | [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin) |
| ssrf-and-logging.md: deny list | 100.100.100.200, the Alibaba Cloud metadata address, was allowed | Added 100.64/10, 192.0.0/24, 198.18/15 and 240/4 | Run, [IANA registry](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml), [Alibaba Cloud](https://www.alibabacloud.com/help/en/ecs/user-guide/view-instance-metadata) |
| ssrf-and-logging.md: other samples | `createWebhook` had no session check and did not compile. A repeated `?redirect=` threw. `log()` let details replace `level` and `event`. `vercel logs <url>` is not a documented form | Corrected | `tsc`, run, [Vercel logs](https://vercel.com/docs/cli/logs) |
| file-uploads.md | Missed that Next.js 16 cuts a body at 10 MB on every path `proxy.ts` runs for. S3 cannot set `nosniff` from a presigned URL | Both added | Next.js run, [proxyClientMaxBodySize](https://nextjs.org/docs/app/api-reference/config/next-config-js/proxyClientMaxBodySize), [GetObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html) |
| access-control.md, ai-tools.md: ids, greps, link | CUID v1 is deprecated for leaking information. Two greps missed the FAIL samples in their own file. The MCP link was one revision old | CUID2. Greps fixed. Link is 2026-07-28 | Greps run on the FAIL samples, [MCP changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) |

**After an independent review of this pass, same day.** Every finding was checked before the text changed.

- CI secret scan: `actions/checkout` fetches one commit, so a key added and then removed on the branch passed. Now `fetch-depth: 0`. With full history, Gitleaks still missed a key typed into a merge commit, because `git log` skips merge diffs, so the command also passes `-m`. Six throwaway repos were scanned with the exact command, including a pull request merge ref and a clean repo.
- Reset limit: the first version of this fix allowed 5 mails an hour while links last 30 minutes. On a fake clock, a flood left the owner with a dead link and no new one for up to 31 minutes. With 3 in 15 minutes there was always a live link during the flood, over runs of 5 and 10 hours, and the next mail was at most 901 seconds away.
- Body limit: 12 MB was sent with a matcher, without one, with the route left out, and with the option raised. Only paths the proxy runs for were cut.
- `min-release-age`: on npm 11.20.0 and 12.2.3, `npm ci` and `npm install` with a lockfile installed a version published that day. Without a lockfile npm picked an older one ([npm config](https://docs.npmjs.com/cli/v12/using-npm/config)).
- The hardcoded secret grep, the Vercel CLI versions and the image digest are in the table above. The digest was read from the registry for v8.30.1.

**Right as written.** TOTP (all six RFC 6238 SHA-1 vectors, replay, 5 parallel tries, hostile codes), reset and backup codes spent once under 20 parallel requests, the ticket reservation lock, tool approval (forged, tampered, copied to another user, replayed, 10 parallel), MCP pinning, `isTrustedRequest`, `readCappedForm`, `saveUpload`, the Stripe webhook, path traversal, `SafeLink`, the nonce CSP, and the Server Action origin rules.

**How it was run.** Node 26.12.1 on Windows, TypeScript 7.1.2. Every `ts` and `tsx` block was extracted from the markdown and type checked against the real packages, with a planted error to prove the check works. The modules were then assembled from the same text and run: 265 assertions, all passing after the edits. Versions: next 16.5.3, react 19.3.1, zod 4.6.7, ai 7.1.22, @ai-sdk/mcp 2.0.122, @upstash/ratelimit 2.2.4, undici 8.14.1, jose 6.3.1, argon2 0.45.3, stripe 23.4.0, drizzle-orm 0.45.4, @clerk/nextjs 7.15.3. Postgres 18, Redis 8 and MongoDB 8 ran in containers. The CSP, cookie, origin, body limit and startup claims ran on a built Next.js app, with Chromium. `next/headers`, `next/server` and `next/navigation` were stubbed in the unit runs. Mail, CAPTCHA, storage and the model were stubs.

## Review record, 2026-12-17

KEEP, REVISE, ADD or REMOVE per section, with the source read on 2026-12-17.

| Section | Verdict | What and why | Source |
| --- | --- | --- | --- |
| SKILL.md: API Top 10 (2023) map, Web Top 10 (2025) map | KEEP | No newer API edition exists, and the 2025 Web list names and order still match. | [API Security Top 10 2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/), [Top 10:2025](https://top10.owasp.org/2025/) |
| SKILL.md: checklist | REVISE | The dependency line now says `next` must carry the fixes from its own security advisories, not only a clean `npm audit`. | [Next.js advisories](https://github.com/vercel/next.js/security/advisories) |
| SKILL.md: AI tools map (LLM and ASI ids) | KEEP | LLM01, LLM03, LLM06 and LLM10 names match the 2026 LLM list. | [LLM Top 10 2026](https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/), [Agentic Top 10 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) |
| authentication.md: proxy.ts, CVE-2025-29927 | KEEP, ADD | CVE fix versions unchanged. Added the matcher query-parameter bypass GHSA-v3w4-h9c5-whmh (fixed in 16.5.2 and 15.5.31) and the rule it supports: authorize in the destination, not in a matcher. | [GHSA-v3w4-h9c5-whmh](https://github.com/vercel/next.js/security/advisories/GHSA-v3w4-h9c5-whmh), [proxy.js](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) |
| authentication.md: Clerk | KEEP | `createRouteMatcher()` is still deprecated for route protection, `proxy.ts` is the Next 16 file name. | [Clerk clerkMiddleware](https://clerk.com/docs/reference/nextjs/clerk-middleware) |
| authentication.md: Argon2id, scrypt, bcrypt | KEEP | 19 MiB, 2 iterations, parallelism 1. scrypt N=2^17, r=8, p=1. bcrypt 10 or more, 72 bytes. | [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |
| authentication.md: TOTP | REVISE | The replay check is now one conditional update (`advanceTotpStep`) so parallel requests cannot both accept a code. Added: seed encrypted with a KMS or HSM key, never returned after enrollment, re-enroll on suspected leak, per-token drift instead of a wider window, and the limit against live phishing proxies. | [MFA Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238.html) |
| authentication.md: reset, backup codes, passkeys | KEEP | Host header guidance (config-built URLs) still matches. | [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [Input Validation: Host and Forwarded Headers](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) |
| security-headers.md: CSP nonce, SRI | KEEP | SRI is still experimental and App Router only. Nonce needs dynamic rendering. | [Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy) |
| security-headers.md: Server Action origin check, `allowedOrigins` | KEEP | POST only, Origin compared with `x-forwarded-host` or `host`, wildcard rules match. Read the 16.5.3 source: a missing Origin still logs a warning and passes. The config page now states the option stays under `experimental.serverActions`. | [serverActions config](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions), [data security](https://nextjs.org/docs/app/guides/data-security), `action-handler.ts` at v16.5.3 |
| security-headers.md: Route Handler CSRF | KEEP | Fetch Metadata first with a mandatory Origin fallback, exact match, `null` rejected, `__Host-` cookie. The sheet now says Sec-Fetch-* is in all major browsers since March 2023. | [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |
| security-headers.md, sources | REVISE | Vercel Conformance, MDN CSP and Observatory links had moved. | The three pages |
| ssrf-and-logging.md: validateUrl, safeFetch, deny list | REVISE | Added the NAT64 ranges 64:ff9b::/96 and 64:ff9b:1::/48 the cheat sheet now lists. The mapped IPv4 note stays. Added undici 8's Node 22.19 floor. | [SSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [undici Client](https://github.com/nodejs/undici/blob/main/docs/docs/api/Client.md) |
| ssrf-and-logging.md: Node links | REVISE | Pointed at the current LTS docs (26) instead of 22. Same APIs. | [net](https://nodejs.org/docs/latest-v26.x/api/net.html), [dns](https://nodejs.org/docs/latest-v26.x/api/dns.html) |
| input-validation.md: Zod 4, injection, URL injection | KEEP | Zod is 4.x. `z.flattenError`, `z.treeifyError`, `z.strictObject` unchanged. React's `sanitizeURL` is the same in 19.3.1. WSTG NoSQL link had moved. | [Zod](https://zod.dev/v4/changelog), [WSTG NoSQL](https://github.com/OWASP/wstg/blob/master/document/11-Injection/02-NoSQL_Injection.md), [sanitizeURL.js v19.3.1](https://github.com/facebook/react/blob/v19.3.1/packages/react-dom-bindings/src/shared/sanitizeURL.js) |
| file-uploads.md | KEEP, ADD | Layers, magic bytes, naming, headers unchanged. Added the PDF note: a signature check does not see JavaScript, launch actions or embedded files, so strip with CDR or serve as a download. | [File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) |
| rate-limiting.md: Upstash, per-account throttling, GraphQL | KEEP | GraphQL sheet still lists depth, amount, pagination, timeouts, cost and rate limits. | [GraphQL Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html), [Upstash ratelimit](https://upstash.com/docs/redis/sdks/ratelimit-ts/overview) |
| rate-limiting.md: streaming Route Handlers | ADD | An exported `GET` without `HEAD` lets unauthenticated HEAD requests grow memory on self-hosted servers. Export a bodiless `HEAD`. | [GHSA-88fg-wmqf-r2vf](https://github.com/vercel/next.js/security/advisories/GHSA-88fg-wmqf-r2vf) |
| rate-limiting.md, ai-tools.md: example model id | REVISE | `anthropic/claude-sonnet-4.6` replaced by `anthropic/claude-sonnet-5.5`. Both ids are in the gateway list, 5.5 is the current Sonnet. | [AI Gateway models](https://ai-gateway.vercel.sh/v1/models) |
| supply-chain.md: audit commands | KEEP | `npm audit fix` as a subcommand, `pnpm audit --fix` adds overrides, `--fix=update` edits the lockfile. | [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/), [pnpm audit](https://pnpm.io/cli/audit) |
| supply-chain.md: Server Actions encryption key | KEEP, ADD | Per-build default, base64 of 16, 24 or 32 bytes, set at `next build`: unchanged. Added: never put `distDir` inside `public/` (build output including this key was served before 16.5.2 and 15.5.31). | [Self-hosting](https://nextjs.org/docs/app/guides/self-hosting), [data security](https://nextjs.org/docs/app/guides/data-security), [GHSA-rq6j-fh97-5944](https://github.com/vercel/next.js/security/advisories/GHSA-rq6j-fh97-5944) |
| ai-tools.md: approval secret, `toolApproval` | REVISE | `experimental_toolApprovalSecret` is still experimental and still binds tool name, call id and arguments. `needsApproval` is now deprecated for `ToolLoopAgent`, `generateText` and `streamText`. Read from the `ai` 7.1.14 package docs and changelog. | [Tool approvals](https://ai-sdk.dev/docs/agents/tool-approvals), [tool()](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool) |
| ai-tools.md, ssrf-and-logging.md, README.md | REMOVE | Dated review notes moved here. They said what was and was not run, repeated below. | This file |
| access-control.md, data-exposure.md | KEEP | No change from any source above. Next.js data security still shows the same DAL and per-action checks. | [Data security](https://nextjs.org/docs/app/guides/data-security) |

## Sources checked

| Source | Version or date seen | Used for |
| --- | --- | --- |
| [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x00-header/) | 2023 is still the latest edition | Whole map |
| [OWASP Top 10:2025](https://top10.owasp.org/2025/) | Final, A01 to A10 | Whole map |
| [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) | Commit history for each cited sheet since 2026-10-25 read | CSRF, SSRF, GraphQL, File Upload, MFA, Forgot Password, Password Storage |
| [Next.js security advisories](https://github.com/vercel/next.js/security/advisories) | `next` latest 16.5.3 (2026-12-17), backport 15.5.31 (2026-12-15) | Items above |
| [Next.js docs](https://nextjs.org/docs/app/guides/data-security) | Docs for 16.5.3 | Server Actions, proxy, CSP, self-hosting |

Advisories read in full and applied: GHSA-v3w4-h9c5-whmh, GHSA-rq6j-fh97-5944, GHSA-88fg-wmqf-r2vf. GHSA-4f2j-f7g9-g3gf (Server Action redirect chains leak Vercel platform credentials, fixed in 16.5.2 and 15.5.31) has no workaround, so it needs no skill text beyond staying on a patched release. The other December advisories (image optimization, Turbopack fonts, prefetch XSS) are about the framework, not API code, and are out of scope.

## How it was checked, 2026-12-17

- Every external link in the skill was fetched. Six had moved or died and were fixed. A few return 403 to scripts (securityheaders.com, js.stripe.com, socket.dev) and were left.
- The `safeFetch` sample ran on Node 26.12 with undici 8.14.1: `localhost` was refused by the pinned lookup, `example.com` returned 200, and the IPv4-mapped and NAT64 literals were refused by `validateUrl`. A `BlockList` check showed the NAT64 rules match the metadata address in NAT64 form.
- The Server Action origin behaviour was read in `action-handler.ts` at tag v16.5.3.
- The `ai` 7.1.14 tarball was unpacked into its own folder and its docs and changelog read. Nothing from it was run.

## Not checked

- Anything that needs an account: `vercel env add` and `vercel logs` against a project, a real CAPTCHA, Stripe, Clerk, S3 or model provider. The Clerk sample was type checked only.
- The CSP host lists were compared with the vendor pages, not loaded in a browser with each vendor's script.
- The approval button was type checked, not clicked in a running `useChat` app. The MCP server was a small local one, not a third party's.
- Whether TruffleHog reads merge commits.
- Key rotation and rolling deploys of the Server Actions key, a GraphQL server, and WebAuthn (the skill has no sample for either of the last two).
- securityheaders.com and socket.dev return 403 to scripts.
- No model benchmark was run. Test prompts for the new text are in [reviews/api-security/tasks.md](../../reviews/api-security/tasks.md).

## Earlier records

### Scoped security follow-up (2026-10-21)

Actually checked 2026-10-21 (Pacific/Honolulu), after #12/#13. This covers previously deferred deployment-key/GraphQL sections and adjacent provider/provisioning guidance; it is not a whole-skill security certification. Preserve the existing OWASP mappings, CORS resources, unrelated auth sections and filenames. Metadata/discovery fields remain unchanged.

| Section | KEEP | REVISE | ADD | REMOVE |
| --- | --- | --- | --- | --- |
| Server Functions key | Strong generated secret and cross-instance coordination | Per-build default, build-time injection, valid AES encoding | Artifact/rotation/version-skew and authorization limits | Claim every server process independently generates a key; universal hosting assumption |
| GraphQL | Cost beyond request count | Real enforcement and configurable limits | Width/list/batch/alias/cancellation test scenarios | Unwired PASS rules and universal depth/score defaults |
| Provider/provisioning | Optional Clerk integration and supported service integrations | Choice and credential lifecycle remain project responsibilities | Scope/environment/rotation checks | Exclusive native-provider, deprecated matcher default, exact null sentinel and no-secrets-management assertions |
| Sources | Primary OWASP/Upstash/Next refs | Link official Server Action security | Scoped records | Third-party newsletter as technical authority |

| Canonical source | Applicable scope/config | Upstream date | Sections checked |
| --- | --- | --- | --- |
| [Next self-hosting](https://nextjs.org/docs/app/guides/self-hosting) | Next16.4.2 live docs, multi-instance builds; check installed version | 2026-10-15 | Key generated per build, base64 AES length, next build injection, deployment skew |
| [Next data security](https://nextjs.org/docs/app/guides/data-security) | App Server Functions/Actions | unknown | Encrypted closures do not replace safe data handling/auth; advanced key override |
| [OWASP GraphQL Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html) | GraphQL APIs; server/plugin integration depends on installed implementation | unknown | DoS depth/amount/cost/timeouts/rate limits and batching; not a universal numeric policy |
| [Clerk middleware](https://clerk.com/docs/reference/nextjs/clerk-middleware) | Optional installed @clerk/nextjs provider integration | 2026-10-21 | Optional integration, Next filename versions and Core3 createRouteMatcher deprecation |
| [Vercel Integrations](https://vercel.com/docs/integrations) | Supported service provisioning | unknown | Integrations provision supported services, not a general elimination of secret lifecycle work |
| [Clerk App Router auth](https://clerk.com/docs/reference/nextjs/app-router/auth) | Core3 SDK, organization context and explicit sample admin policy; older SDK differs | 2026-10-21 | isAuthenticated/auth requirements and resource checks |
| [Vercel environment variables](https://vercel.com/docs/environment-variables) | Project/environment configuration | unknown | Environment scoping and managed configuration |

Every row was checked 2026-10-21; unknown upstream dates were not inferred from fetch time. Primary-source review supports the prose decisions, not deployment success. The old GraphQL array had no callers or server integration in this markdown-only repo; resource callers remain intact. No runtime script or new dependency is needed for a server-agnostic policy. No external skill code was reused.

Validation: frontmatter/discovery unchanged, local links/whitespace checked. Six extracted Clerk action policy cases passed with auth/DB stubs; actual SDK/provider/tenant integration is untested. Locally confirmed base64 round-trips 16/24/32-byte fixture keys and rejects an invalid byte length; no production secret generated or logged. No real GraphQL server enforcement, key rotation, rolling deployment or provider integration was executed. Those require the target application's runtime/config. No new model benchmark or security certification is claimed. Recheck after relevant upgrades/deployment failures or after three months of active reliance; age alone is not a defect.

### 2026-11-01 follow-up: bug fixes and new topics

Checked 2026-11-01. Five bug fixes and seven additions, listed below. Topics were borrowed from an outside list. No text or code was copied from it. Every claim below was read on the source page that day.

| Section | KEEP | REVISE | ADD | REMOVE |
| --- | --- | --- | --- | --- |
| Supply chain audit | `npm audit`, `pnpm audit` | `npm audit fix` is a subcommand. `pnpm audit --fix` adds overrides | `--fix=update` | `npm audit --fix` |
| Data exposure API6 | Per-order and per-event caps | Check and insert in one transaction with a row lock | `sum()` bigint cast, conditional `UPDATE` for shared caps | Unlocked SUM then INSERT |
| SSRF | Allowlist, HTTPS only, no redirects, timeouts | `validateUrl` checks IP literals, `safeFetch` pins the checked IP | DNS resolve of A and AAAA, BlockList ranges, undici custom lookup | Hostname regex deny list that never saw an IP |
| Input validation | Zod schemas | `z.flattenError(error)` | Command injection, NoSQL operator injection | `error.flatten()` |
| CSRF | Server Action origin check, Route Handler check | Actions are POST-only, missing Origin only warns, `allowedOrigins` | Fetch Metadata first, exact Origin fallback, `__Host-` cookie, SameSite as defence in depth | "No additional CSRF protection needed" |
| File uploads | Avatar byte check idea | Moved to `file-uploads.md` as one home | Size caps per layer, random names, scan hook, separate origin, serving headers | Duplicate snippet in SSRF |
| Authentication | Same reset response for every email | Reset request runs in `after()` for even timing | `generateResetToken`, `consumeResetToken`, TOTP, backup codes, MFA recovery, passkeys | Undefined `generateResetToken` |
| Rate limiting | Per-IP auth limit | Login row notes per-account failures | Per-account failure counter that slows, not locks | None |
| Env vars | DAL-only `process.env` | `env` module replaces `!` assertions | Zod schema parsed in `instrumentation.ts` | None |

| Canonical source | Applicable scope/config | Upstream date | Sections checked |
| --- | --- | --- | --- |
| [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit) | npm 11 CLI | unknown | `npm audit [fix\|signatures]`, `--force` needed for SemVer-major |
| [pnpm audit](https://pnpm.io/cli/audit) | pnpm CLI | unknown | `--fix` adds overrides to `pnpm-workspace.yaml`, `--fix=update` updates the lockfile |
| [PostgreSQL explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html) | Postgres current | unknown | `FOR UPDATE` blocks other locks and writes on the row until commit |
| [PostgreSQL aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html) | Postgres current | unknown | `sum(integer)` returns `bigint` |
| [Drizzle pg select builder](https://github.com/drizzle-team/drizzle-orm/blob/main/drizzle-orm/src/pg-core/query-builders/select.ts) | drizzle-orm main | unknown | `.for(strength)` locking clause |
| [node-postgres types](https://node-postgres.com/features/types) | pg | unknown | Types without a parser come back as strings |
| [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) | Server-side fetch | unknown | Check every A and AAAA answer, rebinding, connect to the checked IP, minimum deny list, metadata IP, IMDSv2, no redirects |
| [Node.js 22 net](https://nodejs.org/docs/latest-v22.x/api/net.html) | Node 22 | unknown | `BlockList.addSubnet` and `check`, IPv4-mapped notation, `lookup` connect option, `isIP` |
| [Node.js 22 dns](https://nodejs.org/docs/latest-v22.x/api/dns.html) | Node 22 | unknown | `lookup` with `all: true` callback shape |
| [undici Client](https://github.com/nodejs/undici/blob/main/docs/docs/api/Client.md) | undici main | unknown | `connect` accepts `tls.connect()` options, custom DNS lookup example |
| [Zod error formatting](https://zod.dev/error-formatting), [Zod 4 changelog](https://zod.dev/v4/changelog), [Zod API](https://zod.dev/api) | Zod 4 | unknown | `z.flattenError`, `z.treeifyError`, `.flatten()` and `.format()` deprecated, `z.url`, `z.email`, `z.strictObject`, `z.object` strips unknown keys |
| [Next.js serverActions config](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions) | Next 16 docs | 2026-08-26 | `allowedOrigins` host matching and wildcards, missing Origin warns, `bodySizeLimit` 1 MB default, counts multipart overhead |
| [Next.js data security](https://nextjs.org/docs/app/guides/data-security#allowed-origins-advanced) | Next 16 docs | 2026-10-06 | Actions POST-only, Origin vs Host or X-Forwarded-Host, reverse proxies |
| [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Browser-facing endpoints | unknown | Fetch Metadata for modern browsers with a mandatory Origin fallback, exact origin match, `null` Origin, `__Host-`, SameSite defence in depth, XSS defeats CSRF defences |
| [MDN Sec-Fetch-Site](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site) | Browsers | unknown | Values and forbidden header status |
| [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) | Uploads | unknown | Extension and Content-Type not trusted, signature not alone, generated names, size limits, different host, AV and CDR, image rewriting, CSRF, permissions |
| [OWASP API4:2023](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/), [A06:2025](https://top10.owasp.org/2025/A06_2025-Insecure_Design/) | Mapping | unknown | Maximum upload size; CWE-434 under A06 |
| [MDN Content-Disposition](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition), [X-Content-Type-Options](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options), [SVG script](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/script) | Browsers | unknown | `attachment` vs `inline`, `filename*`, `nosniff` behaviour, script in SVG |
| [OWASP A05:2025 Injection](https://top10.owasp.org/2025/A05_2025-Injection/) | Mapping | unknown | OS command (CWE-77, CWE-78) and NoSQL named |
| [OWASP OS Command Injection Defense](https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html) | Any language | unknown | Avoid commands, separate arguments, allowlists, argument injection and `--`, least privilege |
| [Node.js 22 child_process](https://nodejs.org/docs/latest-v22.x/api/child_process.html) | Node 22 | unknown | `exec` uses a shell, `execFile` does not by default, `shell` option warning, `.bat`/`.cmd` on Windows, promisified `execFile` |
| [OWASP NoSQL Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html), [WSTG NoSQL Injection](https://github.com/OWASP/wstg/blob/master/document/11-Injection/02-NoSQL_Injection.md) | MongoDB | unknown | `$ne` object values, scalar type checks, no client `$where`/`$regex`/`$expr`, server-side JS off, denylist weaker |
| [OWASP Multifactor Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html) | MFA | unknown | Attempt limits, single-use OTP, recovery codes, recovery must not bypass MFA, reauth with an existing factor, notify on change, WebAuthn and user verification, SMS restricted |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | Federal guidance | unknown | Phishing resistance and verifier name binding, look-up secrets stored hashed, salt under 112 bits, OTP accepted once |
| [RFC 6238](https://datatracker.ietf.org/doc/html/rfc6238) | TOTP | 2011 | At most one step back for delay, no second use. `totpAt` matched the RFC 4226 test vectors locally |
| [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) | Password reset | unknown | CSPRNG, stored securely, single use, expiry, same message and timing, Host header, `no-referrer`, no auto-login, end sessions, notify |
| [Next.js after](https://nextjs.org/docs/app/api-reference/functions/after) | Next 15.1+ | 2026-09-16 | Runs after the response, allowed in Server Functions and Route Handlers |
| [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Login | unknown | Failure counter on the account, lockout DoS risk, reset path while locked, CAPTCHA as defence in depth, generic messages |
| [OWASP Credential Stuffing Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html) | Login | unknown | Proxy networks beat IP limits, MFA strongest, breached-password checks, notify on correct password plus failed MFA |
| [Upstash Ratelimit methods](https://upstash.com/docs/redis/sdks/ratelimit-ts/methods) | @upstash/ratelimit | unknown | `getRemaining` returns `{ remaining, reset }`, `resetUsedTokens` |
| [Next.js instrumentation](https://nextjs.org/docs/app/guides/instrumentation), [environment variables](https://nextjs.org/docs/app/guides/environment-variables) | Next 16 docs | 2026-08-06, 2026-08-25 | `register` once per server before requests, `NEXT_RUNTIME`, `NEXT_PUBLIC_` inlined at build only for literal references |

Validation: the pinned lookup and `BlockList` rules ran on local Node 26 (not 22) against `localhost` (blocked) and a public host (connected, certificate valid). That run also showed that a `::ffff:0:0/96` rule blocks every IPv4 address, so it is not in the sample. The TOTP helper matched RFC 4226 vectors. The other samples were checked by reading against the APIs above, not compiled. No upload pipeline, WebAuthn library, Mongo server or proxy deployment was run.
