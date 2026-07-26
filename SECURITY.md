# Security

This is a working audit of Studio Happens Sign, last reviewed 2026-07-02. It
records what has been checked, what was fixed on the spot, and what's still
open. Treat findings older than a few months as a starting point, not a
current guarantee: verify against the code before acting on anything here.

## Summary

| Area | Status |
|---|---|
| Storage quota bypass (client-reported file size) | Fixed 2026-06-30 |
| Rate limiting on signup, OTP, guest uploads, signing | Fixed 2026-06-30 |
| Security headers + CSP | Fixed 2026-06-30 |
| Password floor raised to 8 characters | Fixed 2026-06-30 |
| Raw error messages leaking to clients | Fixed 2026-06-30 |
| Duplicated super-admin email check (5 files) | Fixed 2026-07-02 |
| Timing-unsafe comparison on `CLEANUP_SECRET` | Fixed 2026-07-02 |
| `next` on a version with known CVEs | Fixed 2026-07-02 (16.2.9 → 16.2.12) |
| No dependency vulnerability scanning in CI | Fixed 2026-07-02 (Dependabot + `npm audit`) |
| Admin login has no app-level rate limiting | Open, see below |
| Shared VPS puts hosted-mode Supabase at risk from other tenants | Open, mitigations in progress |
| No `ENCRYPTION_KEY` rotation path | Open, low priority |
| CSP relies on `unsafe-inline` for scripts and styles | Open, accepted for now |

## What's already fixed

**Storage quota bypass.** The upload route used to trust a client-reported
`fileSizeBytes` number, so a lying client could report `0` and upload past
the 250 MB cap. Buckets are now created with a hard 25 MB `fileSizeLimit` and
`application/pdf`-only `allowedMimeTypes` (`lib/limits.ts`), enforced by
Supabase storage itself, not something a client can talk around. The true
object size is also reconciled from storage when a document is sent
(`lib/supabase.ts` → `objectSize()`), so the quota is enforced against reality
rather than a claim.

**Rate limiting.** `lib/rate-limit.ts` is an in-memory fixed-window limiter
applied to every unauthenticated endpoint that does real work: signup
(10/IP/hour), OTP send (20/IP/hour and 5/email/15 minutes, so one address
can't be email-bombed even from many IPs), guest document creation
(20/IP/hour), and the public signing endpoint (30/IP/hour). It's a
single-instance store. If this app ever runs on more than one instance behind
a load balancer, swap the `Map` for a shared store (Redis, Upstash) or the
limits become per-instance instead of global.

**Security headers and CSP.** Set in `next.config.ts`: HSTS,
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, a locked-down
`Permissions-Policy`, and `poweredByHeader: false`. The CSP's `connect-src`
allows `*.supabase.co` and `*.hosting.studiohappens.tech` because documents
upload directly from the browser to Supabase storage via a signed URL.
`script-src` allows `'wasm-unsafe-eval'` for pdf.js's WebAssembly decoders in
production, and `'unsafe-eval'` only in development (Next's Fast Refresh
needs it; production never ships with it).

**Password floor.** Raised from 6 to 8 characters across signup, reset, and
the in-app password-change flow.

**Error messages.** Routes used to return raw Postgres/Supabase error text to
the client (`{ error: err.message }`), which can leak schema details or
internal state. These now log server-side and return a generic message.

**Duplicated super-admin check.** The platform-owner email
(`studiohappens26@gmail.com`) was a literal string copy-pasted into five
different files (`app/admin/page.tsx`, `app/admin/settings/page.tsx`,
`app/admin/super/page.tsx`, `app/api/admin/documents/route.ts`,
`app/api/admin/documents/[id]/send/route.ts`, plus two more inside
`app/api/cleanup/route.ts`). A future rotation of that account, or a typo in
any one copy, would silently unprotect `/admin/super` or misapply the storage
quota exemption in some places but not others. It's now one exported constant
in `lib/constants.ts` (`SUPER_ADMIN_EMAIL`), imported everywhere it's checked.

**Timing-unsafe secret comparison.** `app/api/cleanup/route.ts` compared the
provided `?secret=` query param against `CLEANUP_SECRET` with a plain `!==`,
which short-circuits on the first differing byte and leaks a timing signal an
attacker could use to guess the secret byte by byte over enough requests. It
now uses `lib/constants.ts` → `safeEqual()`, a length check followed by
`crypto.timingSafeEqual`. In practice this endpoint is only reachable by
whoever you gave the cron URL to, so the realistic risk was always low, but
the fix costs nothing.

**Outdated `next`.** `npm audit` on the pre-fix dependency tree showed real,
Next.js-authored CVEs on 16.2.9: a middleware/proxy bypass under Turbopack
with a single locale, SSRF in Server Actions and in rewrites via an
attacker-controlled destination hostname, cache confusion for responses with
request bodies, an unbounded Server Action payload on the Edge runtime, and
unauthenticated disclosure of internal Server Function endpoints. Bumped to
16.2.12 (a same-minor patch release, no code changes needed here), rebuilt,
and confirmed clean with `tsc` and `next build`. Re-auditing afterward, the
`next` package's own advisories are gone; what npm still lists under `next`
is inherited severity from its bundled `postcss` and `sharp`, addressed
below.

**No dependency scanning.** CI ran `npm run build` and nothing else. Added
`.github/dependabot.yml` (weekly npm scan, opens PRs automatically) and an
`npm audit --audit-level=high` step in CI (non-blocking for now, so a
transitive dev-tooling advisory doesn't block every deploy, but visible in
every Actions run).

## Open findings

### Admin login has no application-level rate limiting

The admin login page calls `supabase.auth.signInWithPassword()` directly from
the browser, so it never touches our own API routes, and our
`lib/rate-limit.ts` never sees it. Supabase Auth (GoTrue) has its own
built-in rate limiting, which is almost certainly configured sanely on
supabase.com, but on the **self-hosted Coolify instance**, verify the
`GOTRUE_RATE_LIMIT_*` environment variables are actually set rather than
assuming a safe default. Check the Coolify Supabase service's environment for
something like `GOTRUE_RATE_LIMIT_SIGN_IN_SIGN_UPS`, and confirm it's a real
number, not empty or absurdly high.

**Priority: do soon**, specifically for the hosted-mode Coolify instance.

### Shared VPS risk (the incident this audit grew out of)

The hosted-mode Supabase (`api-sign.hosting.studiohappens.tech`, on Coolify)
shares one Hostinger KVM2 VPS with host nginx, other Coolify apps
(WordPress for a separate client site, other static sites), and whatever
build workloads run there. On 2026-07-02 the full Supabase stack restarted
unexpectedly (all containers showed "Up 42 minutes" against Coolify's own
proxy and DB at "Up 11 days"), coinciding with the VPS running at 9.8/15 GB
RAM and **zero swap**. The exact trigger wasn't proven with an OOM-kill log
entry, but zero swap on a box running Postgres plus whatever else is heavy
enough to fix regardless.

A second, unrelated issue surfaced right after: real PDF uploads failed with
a browser CORS error that was actually nginx's default 1 MB
`client_max_body_size` returning a `413`, whose error page carries no CORS
header, so the browser reported the wrong root cause entirely. Both are
written up in more detail in project memory; the fixes:

- 4 GB swap added (`/swapfile`, `vm.swappiness=10`, persisted in
  `/etc/fstab`). Confirmed present.
- `client_max_body_size 50m;` added to the `http {}` block of
  `/etc/nginx/nginx.conf`, reloaded. Confirmed a 2 MB test upload now returns
  the expected `400` instead of `413`.
- Agreed but **not yet confirmed applied**: memory caps on the other
  Coolify-hosted apps on this box (`NODE_OPTIONS=--max-old-space-size=2048`
  plus a container memory limit on static-site builds, ~1g caps on
  WordPress/MySQL) so a heavy build elsewhere can't starve Supabase again.
  Supabase itself should stay uncapped.

**Priority: confirm the resource caps are actually set in Coolify.** The
underlying constraint (can't move off this VPS or off self-hosted Supabase)
isn't going away, so this is about making the box resilient to its own
tenants, not eliminating the shared risk.

### No key rotation path for `ENCRYPTION_KEY`

Agency Supabase keys and Resend keys are encrypted at rest with AES-256-GCM,
keyed by `ENCRYPTION_KEY` (`lib/crypto.ts`). If that key were ever rotated,
every stored secret becomes undecryptable at once, and there's no migration
tool to re-encrypt existing rows under a new key. In practice this means the
key can never actually be rotated without every connected agency re-entering
their Supabase key and Resend key from Settings. Worth a short runbook at
minimum (how to detect a suspected leak, how to communicate to agencies that
they need to reconnect), even if a zero-downtime rotation tool isn't built.

**Priority: low**, but write the runbook before it's needed, not during an
incident.

### CSP still allows `unsafe-inline`

`script-src` and `style-src` both include `'unsafe-inline'`, needed today for
Next's hydration bootstrap, the inline JSON-LD schema blocks, and Tailwind's
inline styles. This weakens the CSP's actual protection against injected
inline scripts, which is most of what CSP is for. Moving to a nonce-based
policy (Next supports this via middleware setting a per-request nonce header)
would close this, but it's a real change to how every page renders, not a
one-line fix.

**Priority: consider later.** Not urgent by itself, since the app has no
known XSS injection point, but it's the CSP's biggest remaining gap.

## Dependency posture (as of 2026-07-02)

After bumping `next`, `npm audit` still lists five packages at high severity.
None of them are reachable by a real user request:

- **`postcss`** (two copies, pulled in transitively by `@tailwindcss/postcss`
  and by `next` itself): the flagged issues are XSS in stringified CSS
  output and information disclosure via a crafted `sourceMappingURL` in a CSS
  comment. Both require an attacker-controlled CSS input reaching PostCSS at
  build time; this app's stylesheets are all authored in-repo, not accepted
  from user input.
- **`sharp`** (bundled by `next` for `next/image`): this app doesn't use
  `next/image` anywhere (confirmed by grep), so this dependency is present in
  the tree but never invoked by any code path here.
- **`brace-expansion`** and **`js-yaml`**: both several layers deep inside
  ESLint's own dependency tree, a dev-only tool that runs at lint time, never
  in the deployed app.

None of these justify an urgent fix given the actual attack surface, but
Dependabot will now flag it automatically if a patched version becomes
available, so there's no need to re-check manually.

## Design decisions worth knowing, not bugs

**BYO Supabase keys.** An agency can paste their own Supabase service-role
key into Settings, which grants full admin access to their entire Supabase
project. It's encrypted at rest and never sent back to the browser, but the
platform's server can decrypt it on every request by design, that's how the
feature works. A compromise of this server's environment (the
`ENCRYPTION_KEY` plus database access) would expose every connected agency's
Supabase project, not just this app's own data. This is the accepted
trade-off of the "paste your own key" model versus a fully self-hosted
per-agency deployment; it was a deliberate choice, not an oversight.

**IDOR checks.** Every admin document route and every public signing route
scopes its query by `agency_id` in hosted mode (`scopeAgencyId` in
`lib/agency.ts`), so one agency's dashboard can't reach another agency's
documents by guessing an ID. Signing tokens are `randomBytes(24)` (192 bits),
not sequential and not guessable. Guest document IDs are `randomUUID()`.
Checked across every route in `app/api/admin/documents/**` and
`app/api/sign/**` as part of this audit; found consistent.

## If you find something

Email `studiohappens26@gmail.com` or open a private conversation before
filing a public GitHub issue for anything that looks exploitable. Issues
that are clearly just bugs, not security-sensitive, are fine as normal GitHub
issues.
