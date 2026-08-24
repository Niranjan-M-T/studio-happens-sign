# Official Node image, deliberately — not Nixpacks.
#
# Nixpacks builds with a nix-provided Node that links its own glibc from the
# nix store. better-sqlite3's native addon loads under it but segfaults the
# moment a database is opened (verified: `require` succeeds, `new Database()`
# dies with SIGSEGV, and the identical package works on this image). Building
# from source under nix didn't help either. A stock Node image is the fix.
FROM node:22-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── install all dependencies (including dev, needed to build) ──────────────
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ── build ──────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values are inlined into the client bundle at build time, so
# this one has to be present here, not just at runtime.
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
RUN npm run build

# ── runtime dependencies only ──────────────────────────────────────────────
FROM base AS proddeps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ── runtime ────────────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=proddeps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts

# The SQLite file and uploaded PDFs live here; mount a persistent volume on it.
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 3000
CMD ["npm", "run", "start"]
