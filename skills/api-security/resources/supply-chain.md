# Supply Chain

> OWASP API9:2023 (Improper Inventory Management), API10:2023 (Unsafe Consumption of APIs), A03:2025 (Software Supply Chain Failures), A08:2025 (Software or Data Integrity Failures)

Your code is only as secure as its weakest dependency.

## Contents

- [Dependency Security](#dependency-security)
- [Environment Variable Security](#environment-variable-security)
- [CI/CD Security](#cicd-security)
- [Third-Party API Security (API10)](#third-party-api-security-api10)
- [API Versioning and Inventory (API9)](#api-versioning-and-inventory-api9)
- [Server Actions Encryption Key](#server-actions-encryption-key)
- [Audit Patterns](#audit-patterns)
- [Sources](#sources)

## Dependency Security

### Audit Regularly

```bash
# npm — built-in audit
npm audit
npm audit fix    # subcommand, not a flag. Applies semver-compatible fixes

# pnpm
pnpm audit
pnpm audit --fix          # adds overrides to pnpm-workspace.yaml
pnpm audit --fix=update   # updates the lockfile instead of adding overrides

# GitHub — automatic via Dependabot
# .github/dependabot.yml
```

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    open-pull-requests-limit: 10
    groups:
      production:
        dependency-type: production
      development:
        dependency-type: development
```

### Lockfile Integrity

```bash
# Always commit your lockfile
# package-lock.json (npm) or pnpm-lock.yaml (pnpm)

# In CI, use frozen lockfile installs
npm ci           # npm — fails if lockfile doesn't match
pnpm install --frozen-lockfile  # pnpm equivalent
```

### Dependency Scanning Tools

| Tool | What It Does | When |
|------|-------------|------|
| `npm audit` | Checks npm advisory database | Every install, CI |
| Dependabot | PRs for vulnerable deps | Automated via GitHub |
| Socket.dev | Detects supply chain attacks (typosquatting, malicious code) | CI, GitHub App |
| Snyk | Deep vulnerability scanning with fix PRs | CI |

## Environment Variable Security

### The Rules

1. **Never hardcode secrets** — always use env vars
2. **Never commit `.env` files** — add to `.gitignore`
3. **Only the DAL accesses `process.env`** — use `server-only` modules
4. **`NEXT_PUBLIC_` prefix exposes to the client** — never use for secrets

```tsx
// FAIL — secret accessible to client
NEXT_PUBLIC_DATABASE_URL=postgres://user:pass@host/db  // exposed in browser bundle

// PASS — server-only env var
DATABASE_URL=postgres://user:pass@host/db  // only accessible in server code
```

```tsx
// FAIL — accessing env vars in a component
export default function Page() {
  const key = process.env.STRIPE_SECRET_KEY  // undefined in client, but risky pattern
}

// PASS — access in DAL only
// data/stripe.ts
import 'server-only'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
```

### Fail Fast on a Missing or Weak Secret

A missing variable does not crash a Next.js app. It shows up later as `undefined`. With `AUTH_SECRET` unset, `new TextEncoder().encode(process.env.AUTH_SECRET)` returns an empty key instead of failing. Parse `process.env` once at startup and refuse to run if anything is wrong.

```tsx
// FAIL: the non-null assertion hides a missing key until the first payment
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

// PASS: lib/env.ts. The one place that reads process.env.
import 'server-only'
import { z } from 'zod'

const EnvSchema = z.object({
  DATABASE_URL: z.url(),
  AUTH_SECRET: z.string().min(32),
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_/), // rk_ keys have limited permissions. Prefer one
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

const parsed = EnvSchema.safeParse(process.env)
if (!parsed.success) {
  // Print the variable names only. Never the values.
  const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].join(', ')
  throw new Error(`Invalid environment variables: ${names}`)
}

export const env = parsed.data // typed: env.AUTH_SECRET is a string
```

```tsx
// instrumentation.ts (project root, or src/)
// register() runs once per server instance and must finish before it serves requests.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      await import('./lib/env')
    } catch (error) {
      // A throw alone leaves `next start` running and answering 500, so exit.
      console.error(error)
      process.exit(1)
    }
  }
}
```

Then import `env` from `@/lib/env` everywhere else, for example `new Stripe(env.STRIPE_SECRET_KEY)`. `z.object()` drops every variable not in the schema, so `env` holds only what you declared. `next build` runs the top level of every route module, so a build also needs these variables when a route imports `env`. Keep `NEXT_PUBLIC_` values out of this schema. Next.js inlines them into the client bundle at `next build`, and only where the code writes `process.env.NEXT_PUBLIC_NAME` in full.

### .gitignore

```gitignore
# Environment files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Vercel
.vercel
```

### Secret Scanning

Prevent secrets from leaking into git history:

```bash
# Neither tool is on npm. `npx trufflehog` runs an unrelated package with the same name,
# and `npx gitleaks` has nothing to run. Install the binaries: brew install trufflehog gitleaks

# TruffleHog — scan for secrets in git history
trufflehog git file://. --results=verified

# Gitleaks — fast secret scanner
# -m also reads merge commits, which git log skips by default
gitleaks git . --log-opts="--full-history --all -m"

# Pre-commit hook to prevent secret commits
# .husky/pre-commit
gitleaks git --pre-commit --staged --redact
```

### Vercel Environment Variables

```bash
# Pull env vars from Vercel (includes OIDC tokens for AI Gateway)
vercel link
vercel env pull .env.local

# Add sensitive env vars via CLI (--environment needs Vercel CLI 64.6.0 or later)
vercel env add STRIPE_SECRET_KEY --environment production
vercel env add DATABASE_URL --environment production,preview

# List current env vars
vercel env ls
```

Vercel Marketplace integrations can provision supported services and credentials. Check their environment/project scope and the provider's rotation/revocation behavior; provisioning does not eliminate secrets management. Use the project's chosen provisioning method rather than requiring Marketplace.

## CI/CD Security

### Protect the Build Pipeline

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]

jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<40-character SHA>  # release tag
        with:
          fetch-depth: 0  # the secret scan reads history. The default fetches one commit

      - name: Install dependencies (frozen lockfile)
        run: npm ci

      - name: Audit dependencies
        run: npm audit --audit-level=high

      - name: Scan for secrets
        # v8.30.1, pinned by digest. -m also reads merge commits, which git log skips by default
        run: >-
          docker run --rm -v "$PWD:/repo"
          ghcr.io/gitleaks/gitleaks@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f
          git /repo --redact --log-opts="--full-history --all -m"

      - name: Type check
        run: npx tsc --noEmit

      - name: Lint
        run: npx eslint .
```

### CI/CD Security Checklist

| Check | Why |
|-------|-----|
| Frozen lockfile in CI (`npm ci`) | Installs the exact versions in the lockfile you reviewed. It does not catch a bad lockfile, so review lockfile changes |
| Block dependency install scripts | A `postinstall` runs with the CI job's secrets. npm 12 blocks them until you approve each one (`npm install-scripts approve <pkg>`). On npm 11, use `npm ci --ignore-scripts` |
| Set `min-release-age=7` in `.npmrc` (days) | npm will not pick a version published in the last 7 days, so a bad release has time to be found. `npm ci`, and any install from an existing lockfile, do not check it, so set it where lockfiles are made. A security fix can be held back too: list that package in `min-release-age-exclude` |
| Pin GitHub Actions to commit SHA | Prevents compromised action versions |
| Audit dependencies in CI | Catches newly disclosed vulnerabilities |
| Scan for secrets before deploy | Prevents secret leaks to production |
| Separate staging and production secrets | Limits blast radius |
| Rotate secrets after exposure | Prevents ongoing compromise |

### Pin GitHub Actions

```yaml
# FAIL — mutable tag, could be compromised
- uses: actions/checkout@v4

# PASS — pin the full 40-character commit SHA. The release tag stays in the comment.
- uses: actions/checkout@<40-character SHA>  # release tag
```

## Third-Party API Security (API10)

When your server consumes external APIs, treat their responses as untrusted input.

```tsx
// FAIL — trusting third-party API response
export async function enrichUser(userId: string) {
  const response = await fetch(`https://api.enrichment-service.com/users/${userId}`)
  const data = await response.json()

  // Storing unvalidated data — could contain SQL injection, XSS payloads
  await db.update(users).set({
    company: data.company,
    title: data.title,
  }).where(eq(users.id, userId))
}

// PASS — validate external API response
import { z } from 'zod'

const EnrichmentSchema = z.object({
  company: z.string().max(200).trim(),
  title: z.string().max(100).trim(),
})

export async function enrichUser(userId: string) {
  const response = await fetch(`https://api.enrichment-service.com/users/${userId}`, {
    signal: AbortSignal.timeout(5000),  // timeout to prevent hanging
  })

  if (!response.ok) {
    console.error(`Enrichment API failed: ${response.status}`)
    return  // fail gracefully
  }

  const parsed = EnrichmentSchema.safeParse(await response.json())
  if (!parsed.success) {
    console.error('Enrichment API returned invalid data:', parsed.error)
    return
  }

  await db.update(users).set(parsed.data).where(eq(users.id, userId))
}
```

### Third-Party API Checklist

| Rule | Why |
|------|-----|
| Validate all responses with Zod | Prevents injection via third-party data |
| Set timeouts on all fetch calls | Prevents resource exhaustion |
| Use HTTPS only | Prevents man-in-the-middle |
| Don't follow redirects blindly | Prevents data exfiltration |
| Log integration failures | Detect compromised providers early |
| Review third-party security before integration | Shared responsibility |

## API Versioning and Inventory (API9)

Undocumented and forgotten API endpoints are a major attack surface.

```tsx
// FAIL — legacy v1 API still running, unmonitored
// app/api/v1/users/route.ts — no rate limiting, no auth, forgotten
// app/api/v2/users/route.ts — current version with all security controls

// PASS — retirement strategy
// 1. Remove old API routes entirely
// 2. Or redirect to current version
export async function GET() {
  return Response.json(
    { error: 'API v1 is deprecated. Use /api/v2/users instead.' },
    { status: 410 }  // 410 Gone
  )
}
```

### API Inventory Checklist

- [ ] All API endpoints are documented (OpenAPI/Swagger or at minimum a README)
- [ ] No test/debug endpoints in production (`/api/debug`, `/api/test`, `/api/seed`)
- [ ] All API versions have equivalent security controls
- [ ] Deprecated versions return 410 with migration guidance
- [ ] Non-production environments don't use production data

## Server Actions Encryption Key

Check the installed Next version and deployment platform before configuring keys. The default key is generated per build, not per server process. Replicas of the same build should share that artifact; separately built instances need a consistent key where they must interoperate.

For supported Next.js self-hosting, provide NEXT_SERVER_ACTIONS_ENCRYPTION_KEY **during next build** through secret management. The key is embedded into build output and used at runtime; setting it only on next start does not rewrite the built artifact. The documented format is base64 of 16, 24 or 32 bytes; 32 random bytes is a suitable default.

```bash
# Generate once through secure provisioning, not separately in each replica.
# Do not commit or print the resulting secret into build logs.
openssl rand -base64 32
# Supply NEXT_SERVER_ACTIONS_ENCRYPTION_KEY from the CI secret store to next build.
```

Do not set `distDir` to a folder inside `public/` or any other statically served folder. Next.js before 16.5.2 and 15.5.31 then served the build output, which includes this key, to anyone ([GHSA-rq6j-fh97-5944](https://github.com/vercel/next.js/security/advisories/GHSA-rq6j-fh97-5944)). The default `.next` is not affected.

Plan rotation and rolling-deployment/version-skew handling; a shared key alone does not keep old action IDs valid. Encryption is not authorization and does not make secret closure capture a safe design. For managed hosting use its documented behavior rather than assuming every platform handles this identically.

Sources: [Next multi-server key/build guidance](https://nextjs.org/docs/app/guides/self-hosting#server-functions-encryption-key), [data security](https://nextjs.org/docs/app/guides/data-security#overwriting-encryption-keys-advanced). Scoped review: [SOURCES.md](../SOURCES.md).

## Audit Patterns

```bash
# Find hardcoded secrets
grep -rn "[sr]k_live\|[sr]k_test\|password\s*=\s*['\"]" --include="*.ts" --include="*.tsx" --include=".env*" | grep -v node_modules

# Find NEXT_PUBLIC_ vars that look like secrets
grep -rn "NEXT_PUBLIC_.*SECRET\|NEXT_PUBLIC_.*KEY\|NEXT_PUBLIC_.*PASSWORD\|NEXT_PUBLIC_.*TOKEN" --include="*.ts" --include=".env*"

# Find unvalidated third-party API responses
grep -rn "await.*fetch\|axios\.\(get\|post\)" --include="*.ts" -A5 | grep -v "safeParse\|parse(\|Schema\|validate"

# Find forgotten API routes
find . -name "route.ts" -path "*/api/*" | sort
```

## Sources

- [OWASP API9:2023 — Improper Inventory Management](https://api-security.owasp.org/editions/2023/en/0xa9-improper-inventory-management/)
- [OWASP API10:2023 — Unsafe Consumption of APIs](https://api-security.owasp.org/editions/2023/en/0xaa-unsafe-consumption-of-apis/)
- [OWASP A03:2025 — Software Supply Chain Failures](https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/)
- [OWASP A08:2025 — Software or Data Integrity Failures](https://top10.owasp.org/2025/A08_2025-Software_or_Data_Integrity_Failures/)
- [Gitleaks](https://github.com/gitleaks/gitleaks) and [TruffleHog](https://github.com/trufflesecurity/trufflehog)
- [npm 12: `allowScripts`](https://docs.npmjs.com/cli/v12/using-npm/config)
- [Stripe API keys](https://docs.stripe.com/keys) and [Vercel `env`](https://vercel.com/docs/cli/env)
- [Socket.dev — Supply Chain Security](https://socket.dev/)
- [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/) and [pnpm audit](https://pnpm.io/cli/audit)
- [Next.js instrumentation `register`](https://nextjs.org/docs/app/guides/instrumentation)
- [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [Zod 4 API](https://zod.dev/api)
