# Authentication

> OWASP API2:2023 (Broken Authentication), A07:2025 (Authentication Failures), A04:2025 (Cryptographic Failures)

Authentication verifies identity. Get it wrong and every other security control is meaningless — the attacker is "you."

## Contents

- [Authentication Architecture in Next.js](#authentication-architecture-in-nextjs)
- [Session Management](#session-management)
- [JWT Security](#jwt-security)
- [Auth with Clerk (Optional Provider)](#auth-with-clerk-optional-provider)
- [Password Security](#password-security)
- [Re-Authentication for Sensitive Operations](#re-authentication-for-sensitive-operations)
- [Account Enumeration Prevention](#account-enumeration-prevention)
- [Password Reset](#password-reset)
- [Multi-Factor Authentication](#multi-factor-authentication)
- [Webhook Authentication](#webhook-authentication)
- [Sources](#sources)

## Authentication Architecture in Next.js

```
Browser → proxy.ts (redirect unauthenticated) → Page (Server Component)
                                                      ↓
                                                 getCurrentUser() (cached per request)
                                                      ↓
                                              Server Action / Route Handler
                                                      ↓
                                              Data Access Layer (re-verify auth)
```

### proxy.ts

`proxy.ts` (formerly `middleware.ts` — renamed in Next.js 16) intercepts requests before they reach pages. Use it to redirect unauthenticated users — but never as the only auth check.

```tsx
// src/proxy.ts (or proxy.ts at project root if not using src/)
import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_PATHS = new Set(['/', '/login', '/signup', '/api/health'])

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public paths
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next()

  // Allow static assets and Next.js internals
  if (pathname.startsWith('/_next/') || pathname.startsWith('/favicon')) {
    return NextResponse.next()
  }

  // A present cookie is not a session. Anyone can send `session=x`.
  // This redirect is a convenience. getCurrentUser() is the check.
  const session = request.cookies.get('session')?.value
  if (!session) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}
```

**Critical:** proxy.ts is a convenience redirect, not a security boundary. Server Actions and Route Handlers must re-verify auth independently.

### CVE-2025-29927 — Middleware Bypass

In March 2025, a critical vulnerability (CVSS 9.1) was disclosed: attackers could send an `x-middleware-subrequest` header to bypass all middleware logic, including auth checks.

**Fixed in:** Next.js 12.3.5, 13.5.9, 14.2.25, 15.2.3

Vercel-hosted apps were already protected. Those releases fix this bug only. Later advisories exist, so 15.2.3 is not a current pin.

A later bypass, [GHSA-v3w4-h9c5-whmh](https://github.com/vercel/next.js/security/advisories/GHSA-v3w4-h9c5-whmh), hit apps that guard a route with a `proxy.ts` / `middleware.ts` matcher that has query conditions. A request that repeats a query parameter can match differently from how the route reads it. It is fixed in 16.5.2 and 15.5.31. Keep auth in the destination route, as below, and the matcher is not a boundary you depend on.

**Lesson:** This is why auth must be checked in the DAL, not just in middleware. Defense in depth.

### getCurrentUser() — Cached Auth Check

The core auth primitive. Uses React's `cache()` to share the result across a single request without prop-drilling.

```tsx
// data/auth.ts
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'

const SECRET = new TextEncoder().encode(process.env.AUTH_SECRET)

export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies()
  const token = cookieStore.get('session')?.value
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, SECRET)
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null

    // jwtVerify does not revoke anything. The session row does.
    // The role comes from the users row, so a demotion counts on the next request.
    const [session] = await db
      .select({ id: sessions.id, role: users.role })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, payload.sid), eq(sessions.userId, payload.sub)))
    if (!session) return null

    return {
      id: payload.sub,
      sessionId: session.id,
      role: session.role,
      isAdmin: session.role === 'admin',
    }
  } catch {
    return null  // expired, tampered, or invalid
  }
})
```

**Key points:**
- `server-only` prevents import from Client Components
- `cache()` deduplicates across the same request (not across requests)
- Never returns raw database user. Returns a minimal object
- Catches all JWT errors: expired, tampered, malformed
- Rejects the token when the session row is gone, so logout and password change revoke it
- Reads the role from the database, not the token. A role in the JWT stays valid until the token expires

## Session Management

### Cookie-Based Sessions

```tsx
// FAIL — insecure cookie settings
import { cookies } from 'next/headers'

export async function createSession(userId: string) {
  const token = await signJWT({ sub: userId })
  const cookieStore = await cookies()
  cookieStore.set('session', token)  // missing security flags
}

// PASS — secure cookie settings
export async function createSession(userId: string) {
  const [session] = await db.insert(sessions).values({ userId }).returning({ id: sessions.id })
  const token = await signJWT({ sub: userId, sid: session.id })
  const cookieStore = await cookies()
  cookieStore.set('session', token, {
    httpOnly: true,       // prevents XSS from reading the cookie
    secure: true,         // HTTPS only
    sameSite: 'lax',      // blocks most cross-site sends, not a full CSRF fix
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours — not weeks
  })
}
```

### Session Invalidation

```tsx
// Logout deletes this session's row. The JWT cookie is useless once that row is gone.
// Other devices stay signed in; "sign out everywhere" deletes by userId instead.
'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function logout() {
  const user = await getCurrentUser()
  if (user) {
    await db.delete(sessions).where(eq(sessions.id, user.sessionId))
  }

  const cookieStore = await cookies()
  cookieStore.delete('session')
  redirect('/login')
}
```

## JWT Security

| Rule | Why |
|------|-----|
| Always verify signature | `{"alg":"none"}` attacks bypass unsigned tokens |
| Always check expiration | Stolen tokens should expire |
| Use short TTLs (15min–24h) | Limits damage window from stolen tokens |
| Store in httpOnly cookie, not localStorage | XSS can't read httpOnly cookies |
| Rotate signing keys | Limits blast radius of key compromise |
| Never put sensitive data in payload | JWTs are base64-encoded, not encrypted |

```tsx
// FAIL — accepting unsigned JWTs
import jwt from 'jsonwebtoken'
const decoded = jwt.decode(token)  // decode() does NOT verify!

// PASS — always verify
import { jwtVerify } from 'jose'
const { payload } = await jwtVerify(token, SECRET)
```

```tsx
// FAIL — sensitive data in JWT payload
const token = await new SignJWT({
  sub: user.id,
  ssn: user.ssn,         // visible to anyone who base64-decodes
  creditCard: user.card,  // the token
})

// PASS — minimal claims only
const token = await new SignJWT({
  sub: user.id,
  sid: session.id, // look the role up per request, do not carry it here
})
  .setProtectedHeader({ alg: 'HS256' })
  .setIssuedAt()
  .setExpirationTime('24h')
  .sign(SECRET)
```

## Auth with Clerk (Optional Provider)

For a project already using Clerk, follow its installed SDK and framework integration. The examples below are optional provider patterns, not a requirement to choose Clerk or install it through a marketplace. Provider authentication still needs application-specific object and role authorization.

The current Core 3 docs deprecate createRouteMatcher for auth gating and prefer checks near the resource. Do not apply that migration blindly to older SDKs; inspect the installed version. For Next.js 16 use proxy.ts; Next.js 15 and earlier use middleware.ts.

```ts
// Minimal Clerk integration; configure production matcher per provider docs.
// It must run for every route/action that uses auth().
import { clerkMiddleware } from '@clerk/nextjs/server'
export default clerkMiddleware()
```

This action sketch targets Core 3 and an **admin-only organization post policy**. Organizations must be enabled and membership mode chosen for the product. A personal-account app should not require an organization merely because this example does. db/posts below are application-owned Drizzle helpers; enforce additional resource policy as needed.

```ts
'use server'
import { auth } from '@clerk/nextjs/server'
import { db, posts } from '@/lib/db'

export async function createPost(data: FormData) {
  const { isAuthenticated, userId, orgId, has } = await auth()
  if (!isAuthenticated || !userId) throw new Error('Unauthorized')
  if (!orgId) throw new Error('Select an organization first')
  if (!has({ role: 'org:admin' })) throw new Error('Forbidden')
  const title = data.get('title')
  if (typeof title !== 'string' || !title.trim() || title.length > 200) {
    return { error: 'Enter a title of 1 to 200 characters.' }
  }
  await db.insert(posts).values({
    title: title.trim(), authorId: userId, organizationId: orgId,
  })
  return { ok: true }
}
```

Core 2 lacks isAuthenticated; follow its auth/session guidance instead of copying the Core 3 check. An active organization can be absent; do not depend on an exact orgSlug null/undefined sentinel or redirect every signed-in user into an organization loop. Check current verified session context and the app's membership policy.

Sources: [Clerk middleware](https://clerk.com/docs/reference/nextjs/clerk-middleware), [App Router auth](https://clerk.com/docs/reference/nextjs/app-router/auth). Scope and untested integration limits: [SOURCES.md](../SOURCES.md).

## Password Security

If you're implementing custom auth (not Clerk/Auth0):

```tsx
// FAIL — plaintext or weak hashing
import crypto from 'crypto'
const hash = crypto.createHash('md5').update(password).digest('hex')  // crackable in seconds

// PASS — Argon2id at the OWASP minimum
import { randomUUID } from 'node:crypto'
import argon2 from 'argon2'

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456, // 19 MiB
    timeCost: 2,
    parallelism: 1,
  })
}

// Checked when the account does not exist, so that answer takes as long as a real one.
const DUMMY_HASH = hashPassword(randomUUID())

export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const matches = await argon2.verify(hash ?? (await DUMMY_HASH), password)
  return hash !== undefined && matches
}
```

| Algorithm | Status | Notes |
|-----------|--------|-------|
| MD5, SHA-1, SHA-256 | Never use for passwords | Fast hashes are cheap to crack |
| Argon2id | Use this | OWASP minimum: 19 MiB, 2 iterations, parallelism 1 |
| scrypt | If Argon2id is unavailable | Memory-hard. OWASP: N=2^17, r=8, p=1 |
| bcrypt | Legacy only | Work factor 10 or more. Ignores bytes after 72 |

## Re-Authentication for Sensitive Operations

```tsx
// FAIL — allows password change without re-auth
'use server'
export async function changePassword(newPassword: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Unauthorized')
  await db.update(users).set({ passwordHash: await hashPassword(newPassword) })
}

// PASS — requires current password to change
'use server'
export async function changePassword(currentPassword: string, newPassword: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Unauthorized')

  const [dbUser] = await db.select().from(users).where(eq(users.id, user.id))
  const valid = await verifyPassword(currentPassword, dbUser.passwordHash)
  if (!valid) throw new Error('Current password is incorrect')

  await db.update(users).set({
    passwordHash: await hashPassword(newPassword),
  }).where(eq(users.id, user.id))

  // Drops every session row. The next request fails getCurrentUser.
  await db.delete(sessions).where(eq(sessions.userId, user.id))
}
```

## Account Enumeration Prevention

```tsx
// FAIL — different messages reveal account existence
if (!user) return { error: 'No account with that email' }
if (!validPassword) return { error: 'Wrong password' }

// FAIL: same message, but no hash is checked for a missing account, so it answers faster
if (!user || !await verifyPassword(password, user.passwordHash)) {
  return { error: 'Invalid email or password' }
}

// PASS: same message and the same work for both cases
const valid = await verifyPassword(password, user?.passwordHash)
if (!user || !valid) {
  return { error: 'Invalid email or password' }
}
```

Apply the same principle to password reset. The full flow, including `generateResetToken`, is in [Password Reset](#password-reset).

## Password Reset

A reset link is a password that arrives by email. Treat the token like one.

| Rule | Why |
|------|-----|
| 32 random bytes from `node:crypto` | Long enough that guessing fails |
| Store only its SHA-256 hash | A database leak does not hand out live links |
| Single use, deleted as it is spent | A link in an old email or a log cannot be replayed |
| Short expiry (30 minutes here) | Limits how long a leaked link works |
| Same response and timing, account or not | No account enumeration |
| Build the link from a fixed origin | A forged `Host` header cannot point the link at an attacker |
| Revoke every session after the reset, no auto-login | An attacker already signed in is thrown out. The user signs in again, MFA included |

```tsx
// data/password-reset.ts
import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'

const RESET_TTL_MS = 30 * 60 * 1000
const APP_ORIGIN = 'https://myapp.com' // never read from the Host header

// The token has 256 bits of randomness, so a fast hash is enough. It is not a password.
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export async function generateResetToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url')

  // One live token per user. A new request replaces the old link.
  // One upsert, with a unique index on userId. A delete then an insert lets
  // parallel requests leave several live links.
  const fresh = { tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) }
  await db
    .insert(passwordResets)
    .values({ userId, ...fresh })
    .onConflictDoUpdate({ target: passwordResets.userId, set: fresh })

  return token // goes into the email link only. Never stored or logged in plain form
}

export const resetUrl = (token: string) => `${APP_ORIGIN}/reset-password?token=${token}`

export async function consumeResetToken(token: string): Promise<string | null> {
  // Delete and return in one statement, so two concurrent requests cannot both spend it.
  const [record] = await db
    .delete(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hashToken(token)), gt(passwordResets.expiresAt, new Date())))
    .returning({ userId: passwordResets.userId })
  return record?.userId ?? null
}
```

```tsx
// app/reset-password/actions.ts
'use server'
import { after } from 'next/server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { consumeResetToken, generateResetToken, resetUrl } from '@/data/password-reset'

export async function requestPasswordReset(formData: FormData) {
  // Rate limit by IP and by email first: see rate-limiting.md
  const parsed = z.email().safeParse(formData.get('email'))

  if (parsed.success) {
    const email = parsed.data.toLowerCase()
    // after() runs once the response is sent, so a real account does not answer slower.
    after(async () => {
      const [user] = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(eq(users.email, email))
      if (user) await sendPasswordResetEmail(user.email, resetUrl(await generateResetToken(user.id)))
    })
  }

  return { success: 'If an account exists, a reset email has been sent.' }
}

const ResetSchema = z.object({
  token: z.string().min(40).max(64),
  password: z.string().min(15).max(128),
})

export async function resetPassword(formData: FormData) {
  const parsed = ResetSchema.safeParse({
    token: formData.get('token'),
    password: formData.get('password'),
  })
  if (!parsed.success) {
    // The token is not spent yet, so a password that is too short can be fixed and sent again.
    return parsed.error.issues.some((issue) => issue.path[0] === 'token')
      ? { error: 'This reset link is invalid or has expired.' }
      : { error: 'Use a password of 15 to 128 characters.' }
  }

  const userId = await consumeResetToken(parsed.data.token)
  if (!userId) return { error: 'This reset link is invalid or has expired.' }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(eq(users.id, userId))
  await db.delete(sessions).where(eq(sessions.userId, userId)) // every device signs in again
  after(() => sendPasswordChangedEmail(userId)) // tell the owner, without the password

  redirect('/login') // no auto-login, so MFA still applies
}
```

Serve the reset page with `Referrer-Policy: no-referrer`, so the token in the URL does not leak through the `Referer` header. A reset never turns off MFA. Lost factors go through [MFA recovery](#recovery-without-bypassing-mfa).

## Multi-Factor Authentication

A password-only sign-in is half a login. Keep the session in a "password checked, MFA pending" state, and have `getCurrentUser()` return `null` until the second factor passes. Ask for MFA again before changing the password, the email, or the MFA settings.

| Factor | Phishing-resistant | Notes |
|--------|--------------------|-------|
| Passkey / WebAuthn | Yes | The credential is bound to your origin, so a lookalike site gets nothing usable |
| TOTP app | No | A user can type the code into a phishing page. Still far better than none |
| Backup codes | No | For recovery only. Single use, stored hashed |
| SMS | No | SIM swap and interception. NIST restricts it. Avoid for high-value accounts |

### TOTP: Attempt Limits and No Reuse

```tsx
// data/totp.ts
import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const STEP_SECONDS = 30
const mfaLimiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.fixedWindow(5, '15 m'), // per account, not per IP
  prefix: 'ratelimit:mfa',
})

// RFC 6238: an HMAC-SHA1 of the 30-second step counter, cut to 6 digits.
function totpAt(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const mac = createHmac('sha1', secret).update(counter).digest()
  const offset = (mac.at(-1) ?? 0) & 0x0f
  return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0')
}

export async function verifyTotp(userId: string, code: string): Promise<boolean> {
  const { success } = await mfaLimiter.limit(userId)
  if (!success || !/^\d{6}$/.test(code)) return false

  // The server must read the secret, so it is encrypted at rest (key in a KMS or HSM), not hashed.
  const factor = await getTotpFactor(userId) // { secret: Buffer, lastStep: number }
  if (!factor) return false

  const now = Math.floor(Date.now() / 1000 / STEP_SECONDS)
  // Accept this step and one step back for network delay. Never a step already used.
  for (const step of [now, now - 1]) {
    if (step <= factor.lastStep) continue
    if (timingSafeEqual(Buffer.from(totpAt(factor.secret, step)), Buffer.from(code))) {
      // One conditional UPDATE ... WHERE last_step < step. Two parallel requests with the
      // same code cannot both win it, so the code cannot be replayed.
      return advanceTotpStep(userId, step)
    }
  }
  return false
}
```

Never send the seed back to the client after enrollment. If it may have leaked, enroll a new one: changing the password does not invalidate it. To cope with clock drift, record the drift per token instead of widening the window for everyone. A reuse check does not stop a live phishing proxy that relays the code before the user submits it.

Tell the user out of band when the password was right but the second factor failed. Their password may be known to someone else.

### Backup Codes: Single Use, Stored Hashed

```tsx
// data/backup-codes.ts
import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq } from 'drizzle-orm'

// 128 random bits per code. NIST requires a salt only for look-up secrets under 112 bits.
const hashCode = (code: string) => createHash('sha256').update(code).digest('hex')

export async function createBackupCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: 10 }, () => randomBytes(16).toString('base64url'))
  await db.transaction(async (tx) => {
    // Lock the user row, or two parallel requests leave two live sets.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update')
    await tx.delete(backupCodes).where(eq(backupCodes.userId, userId)) // a new set replaces the old
    await tx.insert(backupCodes).values(codes.map((code) => ({ userId, codeHash: hashCode(code) })))
  })
  return codes // shown once, never stored in plain form
}

export async function useBackupCode(userId: string, code: string): Promise<boolean> {
  // Delete and return in one statement: a code works once, even under concurrent requests.
  const [spent] = await db
    .delete(backupCodes)
    .where(and(eq(backupCodes.userId, userId), eq(backupCodes.codeHash, hashCode(code.trim()))))
    .returning({ id: backupCodes.id })
  return spent !== undefined
}
```

Rate limit `useBackupCode` with the same per-account limiter as TOTP.

### Recovery Without Bypassing MFA

Any way to reset MFA is a way an attacker will try first. Email alone is weak: if the inbox is taken, so is the account.

- Recovery takes a backup code, another enrolled factor, or a real identity check by support
- A password reset does not remove MFA
- Adding, removing, or replacing a factor needs MFA with a factor the user already has, not only a live session
- Notify the user through another channel when a factor changes. Consider a delay before a new factor works on high-value accounts

### Passkeys (WebAuthn)

Use a maintained WebAuthn server library, not hand-written parsing. On the server, check the challenge, the origin, and the relying party ID. Require user verification (PIN or biometric) and check its flag on the server. A touch that only proves presence is not a second factor. Offer passkeys first. Keep TOTP and backup codes for users without them.

## Webhook Authentication

Webhooks are incoming HTTP requests from third-party services. Always verify their authenticity.

```tsx
// app/api/webhooks/stripe/route.ts
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch {
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  // Process verified event
  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutComplete(event.data.object)
      break
  }

  return Response.json({ received: true })
}
```

## Sources

- [OWASP API2:2023 — Broken Authentication](https://api-security.owasp.org/editions/2023/en/0xa2-broken-authentication/)
- [OWASP A07:2025 — Authentication Failures](https://top10.owasp.org/2025/A07_2025-Authentication_Failures/)
- [OWASP A04:2025 — Cryptographic Failures](https://top10.owasp.org/2025/A04_2025-Cryptographic_Failures/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Next.js Security Blog — Server Components and Actions](https://nextjs.org/blog/security-nextjs-server-components-actions)
- [CVE-2025-29927 — Next.js Middleware Bypass](https://github.com/advisories/GHSA-f82v-jwr5-mffw)
- [NIST 800-63b — Digital Identity Guidelines](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
- [OWASP Multifactor Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [RFC 6238 TOTP](https://datatracker.ietf.org/doc/html/rfc6238)
- [Next.js `after`](https://nextjs.org/docs/app/api-reference/functions/after)
