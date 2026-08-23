# Studio Happens — Sign

A lightweight, **multi-tenant**, DocuSign-style e-signature tool. Each agency
signs up, uploads a PDF, places signature / name / date / agency-signature
boxes on the page, shares a link, and their client signs from a phone. The
signed PDF — with the client's drawn signature, the agency's reusable
counter-signature, name, date, and an audit line stamped in — is downloadable
from a per-agency dashboard.

- **Agency sign-up / login:** `/admin/signup`, `/admin/login`
- **Agency dashboard:** `/admin` · **Settings:** `/admin/settings`
- **Client signing link:** `/sign/<agencyId>/<token>` (mobile-first, no login)
- **Stack:** Next.js 16 (App Router) · SQLite (`better-sqlite3`) · local disk storage · pdf.js · pdf-lib · Tailwind v4
- **Hosting target:** Render at `sign.studiohappens.tech`

---

## How multi-tenancy works

One shared SQLite database file holds everything: `agencies` (accounts —
email + bcrypt password + settings), `documents`, `signature_fields`, and
`email_otps`. Every agency's rows are isolated by `agency_id`, and their PDFs
live under their own subfolder of `STORAGE_DIR`. There's no external
database to connect — an account is immediately usable right after sign-up.

Signing links embed the agency id (`/sign/<agencyId>/<token>`) so the public
page can look up the right agency and scope the document lookup to them.

A fixed `GUEST_AGENCY_ID` handles the no-signup "guest" flow (`/guest`):
documents are tagged to that id and to an anonymous cookie session instead of
a real account, and auto-delete after 30 days.

### Auth

Homegrown, not a third-party auth provider: bcrypt password hashes stored on
the `agencies` row, and a `jose`-signed JWT session cookie carrying the
agency id (`lib/session.ts`). `proxy.ts` verifies that cookie on every
`/admin` and `/api/admin` request. Password reset and email-change
confirmation go through a 6-digit OTP emailed via Resend
(`lib/otp.ts` + `email_otps` table).

### Security model (agency secrets)

Each agency can optionally add their own Resend API key so signed PDFs get
emailed automatically. That key is:

- **Encrypted at rest** (AES-256-GCM via [`lib/crypto.ts`](lib/crypto.ts),
  keyed by `ENCRYPTION_KEY`). A database dump alone can't reveal it.
- **Write-only** in the UI — entered once, never sent back to the browser.
- The code is open source so anyone can verify exactly how it's handled.

---

## Run the platform (operator)

### 1. Prerequisites
- Node.js 20+ (built with 22)
- A host with a **persistent volume** for production (the SQLite file + PDFs
  need to survive restarts/redeploys) — a Render disk, a Coolify/Docker
  volume, or any VPS

### 2. Environment variables
Copy `.env.example` to `.env.local` and fill it in:

```bash
DATABASE_PATH=./data/studio-happens-sign.db
STORAGE_DIR=./data/documents
ENCRYPTION_KEY=...    # 32-byte base64 (see below)
AUTH_SECRET=...       # random 32+ chars
RESEND_API_KEY=re_... # platform key, used for OTP emails (signup / password reset)
NEXT_PUBLIC_APP_URL=http://localhost:3000   # prod: https://sign.studiohappens.tech
```

```bash
# ENCRYPTION_KEY:
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# AUTH_SECRET:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

> ⚠️ `ENCRYPTION_KEY` must be the **same** in every environment that reads the
> data. If it changes, previously-encrypted Resend keys can no longer be
> decrypted and agencies must re-add theirs in Settings.

### 3. Run locally
```bash
npm install
npm run dev          # → http://localhost:3000/admin/signup
```

### 4. Deploy to Render
This repo includes [`render.yaml`](render.yaml), with a persistent disk
already configured. **New + → Blueprint** → pick the repo → fill in the
blanked env vars (`ENCRYPTION_KEY`, `AUTH_SECRET`, `RESEND_API_KEY`). Add the
custom domain under **Settings → Custom Domains**.

Render Disks require a paid instance type, not the free tier — the blueprint
uses `starter`. Any host with a persistent volume works the same way.

---

## Use it (an agency)

1. **Sign up** at `/admin/signup` (agency name + email + password, verified
   with a 6-digit email code). The dashboard is ready immediately — no setup
   step.
2. On **Settings**, optionally add a Resend API key to email signed PDFs,
   and draw a reusable signature for counter-signing.
3. **Upload document** → place **Signature / Name / Date / Agency signature**
   boxes → **Generate signing link** → share the `/sign/<agencyId>/<token>` URL.
4. The client opens it on their phone, draws a signature, types their name,
   consents, and submits. The PDF is stamped (client signature + your agency
   counter-signature + name + date + audit line), stored, and emailed if
   configured. The client can download their signed copy.

---

## Project structure

```
app/
  admin/(login, signup, forgot, settings, page, super, documents/[id])
  sign/[agencyId]/[token]/   mobile signing page
  guest/                     no-signup upload + editor
  api/auth/...               signup, login, logout, otp, forgot, reset
  api/admin/...              settings, email, otp, account, documents CRUD, send, pdf
  api/sign/[agencyId]/[token]/...  stream PDF, submit signature, download signed
  api/guest/documents/...    guest upload/edit/send flow
  api/cleanup                 purge documents older than 30 days
  api/health                 keep-alive ping endpoint
components/                  SettingsForm, DocumentEditor, SignFlow, SignaturePad, ...
lib/                         db (SQLite + queries), storage (local disk),
                             agency (session/context resolution), crypto (AES-256-GCM),
                             session (JWT), otp, pdf-stamp, email, tokens, types
proxy.ts                     auth gate for /admin + /api/admin (Next 16 "proxy")
db/schema.sql                reference copy of the schema (lib/db.ts creates it on boot)
render.yaml                  Render Blueprint (includes a persistent disk)
```

## Notes & limitations
- Consent + timestamp + IP + embedded audit trail make this valid for typical
  agreements under ESIGN/eIDAS. It is **not** a regulated/qualified e-signature
  provider for high-stakes legal documents.
- One signer per link by design.
- Single Node instance: the in-memory rate limiter and SQLite file both
  assume one process. Scaling to multiple instances needs a shared rate-limit
  store and a shared/networked database.

## License
[MIT](LICENSE).
