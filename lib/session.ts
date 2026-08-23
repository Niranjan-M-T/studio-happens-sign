import { SignJWT, jwtVerify } from "jose";

/**
 * Multi-tenant session: a signed JWT carrying the logged-in agency's id,
 * stored in an httpOnly cookie. jose is used so the token can be verified in
 * the edge proxy as well as in Node route handlers.
 */
export const SESSION_COOKIE = "sign_session";
const MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 days

function secret(): Uint8Array {
  const raw = process.env.AUTH_SECRET;
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET is not set.");
    }
    return new TextEncoder().encode("dev-insecure-secret-change-me");
  }
  return new TextEncoder().encode(raw);
}

/** Sign a new session token for the given agency. */
export async function signSession(agencyId: string): Promise<string> {
  return new SignJWT({ agencyId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SEC}s`)
    .sign(secret());
}

/** Verifies the token and returns its payload, or null if invalid/expired. */
export async function verifySession(token: string | undefined): Promise<{ agencyId: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const agencyId = payload.agencyId;
    if (typeof agencyId !== "string") return null;
    return { agencyId };
  } catch {
    return null;
  }
}

export const SESSION_MAX_AGE = MAX_AGE_SEC;
