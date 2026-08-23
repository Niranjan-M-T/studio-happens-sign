# Security

This is a working audit of Studio Happens Sign, last reviewed 2026-08-23. It
records what has been checked, what was fixed on the spot, and what's still
open. Treat findings older than a few months as a starting point, not a
current guarantee: verify against the code before acting on anything here.

## 2026-08-23: Supabase removed entirely

The app moved from Supabase (Postgres control plane + a per-agency Supabase
project for "BYO"/hosted data) to a single local SQLite database
(`better-sqlite3`) and local disk storage. This closes out most of the
findings below by removing the attack surface they were about, rather than
patching it:

- **BYO Supabase keys are gone.** Agencies used to be able to paste their own
  Supabase service-role key into Settings, which the platform could decrypt
  and use on their behalf. That whole feature, and the risk of a server
  compromise exposing every connected agency's own database, no longer
  exists — there's nothing to paste, and nothing to decrypt but each
  agency's own optional Resend key.
- **The shared-VPS Supabase incident is moot.** The self-hosted Coolify
  Supabase stack that crashed on 2026-07-02 (see the old writeup, kept below
  for history) is no longer part of this app's runtime at all. There's no
  external Postgres/Auth/Storage service to keep alive.
- **Admin login now goes through our own rate-limited route.** Login used to
  call `supabase.auth.signInWithPassword()` directly from the browser,
  bypassing `lib/rate-limit.ts` entirely. `POST /api/auth/login` now handles
  it server-side (10 attempts/IP/15 min), so this is fixed rather than
  dependent on a third party's GoTrue config.
- **Storage quota is enforced against the real file, always.** The old flow
  trusted a client-reported size at row-creation time and reconciled against
  Supabase storage later. Uploads now go through a single authenticated
  `multipart/form-data` POST that measures the file as it's written to disk
  — there's no separate reconciliation step because there's no window where
  the recorded size could be wrong.
- **Error messages stay generic.** Routes log the real error server-side and
  return a generic message to the client, same as before — this didn't
  depend on Supabase and needed no change.

## Summary

| Area | Status |
|---|---|
| Supabase (control plane + BYO/hosted data planes) removed | Done 2026-08-23 |
| Storage quota bypass (client-reported file size) | Fixed 2026-08-23 (root cause removed) |
| Admin login has no application-level rate limiting | Fixed 2026-08-23 |
| Rate limiting on signup, OTP, guest uploads, signing | In place |
| Security headers + CSP | In place, CSP `connect-src` simplified to `'self'` |
| Password floor at 8 characters | In place |
| Raw error messages leaking to clients | Fixed |
| Duplicated super-admin email check | Fixed (one constant, `lib/constants.ts`) |
| Timing-unsafe comparison on `CLEANUP_SECRET` | Fixed |
| No `ENCRYPTION_KEY` rotation path (now only covers each agency's Resend key) | Open, low priority |
| CSP relies on `unsafe-inline` for scripts and styles | Open, accepted for now |
| Dependency audit | Needs a fresh pass post-migration, see below |

## What's in place

**Auth.** bcrypt password hashes (cost 12) on the `agencies` row, a
`jose`-signed JWT session cookie (`lib/session.ts`) checked by `proxy.ts` on
every `/admin` and `/api/admin` request. Password reset and email changes
require a 6-digit OTP emailed via Resend (`lib/otp.ts`), rate-limited both
per-IP and per-email.

**Rate limiting.** `lib/rate-limit.ts` is an in-memory fixed-window limiter
applied to every unauthenticated endpoint that does real work: signup
(10/IP/hour), login (10/IP/15 min), forgot-password (20/IP/hour and
5/email/15 min), OTP send (20/IP/hour and 5/email/15 min), guest document
creation (20/IP/hour), and the public signing endpoint (30/IP/hour). It's a
single-instance in-memory store — the app itself is designed to run as one
Node process against one SQLite file, so this is consistent with the rest of
the architecture, not a separate limitation. Scaling to multiple instances
would need a shared store (Redis, Upstash) for both the rate limiter and the
database.

**Security headers and CSP.** Set in `next.config.ts`: HSTS,
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, a locked-down
`Permissions-Policy`, and `poweredByHeader: false`. `connect-src` is now just
`'self'` — uploads go straight to the app server instead of a browser-to-storage
signed URL, so there's no longer a third-party host to allow. `script-src`
allows `'wasm-unsafe-eval'` for pdf.js's WebAssembly decoders in production,
and `'unsafe-eval'` only in development (Next's Fast Refresh needs it;
production never ships with it).

**Password floor.** 8 characters minimum across signup, reset, and the
in-app password-change flow.

**Duplicated super-admin check.** The platform-owner email
(`studiohappens26@gmail.com`) is one exported constant in `lib/constants.ts`
(`SUPER_ADMIN_EMAIL`), imported everywhere it's checked, instead of a
copy-pasted literal.

**Timing-unsafe secret comparison.** `app/api/cleanup/route.ts` compares the
`?secret=` query param against `CLEANUP_SECRET` via `lib/constants.ts` →
`safeEqual()` (length check + `crypto.timingSafeEqual`), not a plain `!==`.

**IDOR checks.** Every admin document route and every public signing route
scopes its query by `agency_id` (`getDocumentForAgency`, `getDocumentByToken`
+ an explicit `agency_id` match in `lib/db.ts`), so one agency can't reach
another agency's documents by guessing an id. Signing tokens are
`randomBytes(24)` (192 bits), not sequential and not guessable. Guest
document ids are `randomUUID()`.

## Open findings

### No key rotation path for `ENCRYPTION_KEY`

Each agency's optional Resend API key is encrypted at rest with AES-256-GCM,
keyed by `ENCRYPTION_KEY` (`lib/crypto.ts`). If that key were ever rotated,
every stored Resend key becomes undecryptable at once, and there's no
migration tool to re-encrypt existing rows under a new key. In practice this
means an agency would need to re-enter their Resend key from Settings after
a rotation. The blast radius is smaller than it used to be — this key no
longer protects a Supabase service-role key with admin access to an entire
external project, just an email-sending API key — but a short runbook (how
to detect a suspected leak, how to notify agencies) is still worth writing
before it's needed.

**Priority: low.**

### CSP still allows `unsafe-inline`

`script-src` and `style-src` both include `'unsafe-inline'`, needed for
Next's hydration bootstrap, the inline JSON-LD schema blocks, and Tailwind's
inline styles. This weakens the CSP's protection against injected inline
scripts. Moving to a nonce-based policy (Next supports this via middleware
setting a per-request nonce header) would close this, but it's a real change
to how every page renders, not a one-line fix.

**Priority: consider later.** Not urgent by itself, since the app has no
known XSS injection point, but it's the CSP's biggest remaining gap.

### Dependency audit needs a fresh pass

The last full `npm audit` review predates this migration and was scoped
around Supabase-adjacent packages that no longer apply
(`@supabase/supabase-js`, `@supabase/ssr` are removed; `better-sqlite3` is
new). Run `npm audit` again before the next deploy and re-triage from
scratch rather than trusting the old findings below.

**Priority: do before next deploy.**

## Design decisions worth knowing, not bugs

**One shared SQLite file, one Node process.** All agencies live in one
database file and one `STORAGE_DIR` on disk, isolated by `agency_id` in
every query rather than by separate infrastructure. This is simpler to
operate and reason about than the old control-plane/BYO-data-plane split,
but it does mean a bug in the `agency_id` scoping is the whole isolation
boundary — there's no second layer (like a separate Postgres project per
agency) behind it. The IDOR check above is the mitigation: every route that
touches a document is grep-checked to filter by `agency_id`.

**No signed upload URLs.** Uploads go through the app server directly
(`multipart/form-data` POST), not a two-step "get a signed URL, PUT to
storage" pattern. This means the app server sees every upload's bytes,
which is expected for a self-hosted single-server app and matches how
downloads already worked.

## Historical incident (pre-migration, kept for context)

On 2026-07-02, the self-hosted Coolify Supabase stack this app used to
depend on restarted unexpectedly on a shared Hostinger VPS running low on
memory with zero swap configured. That incident, and the shared-VPS
resource-contention risk it represented, no longer applies now that the app
has no external Supabase dependency at all — there's nothing on that VPS for
this app to lose availability to. The swap and `client_max_body_size` fixes
made at the time remain in place on that VPS for whatever else still runs
there, but are no longer relevant to this app's own security posture.

## If you find something

Email `studiohappens26@gmail.com` or open a private conversation before
filing a public GitHub issue for anything that looks exploitable. Issues
that are clearly just bugs, not security-sensitive, are fine as normal GitHub
issues.
