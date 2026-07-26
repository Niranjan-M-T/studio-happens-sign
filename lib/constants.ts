import { timingSafeEqual } from "crypto";

/**
 * The platform owner's account email. Exempt from the per-agency storage
 * quota and from the 30-day auto-cleanup, and the only account that can
 * reach /admin/super. Single source of truth so every gate stays in sync,
 * do not inline this string elsewhere.
 */
export const SUPER_ADMIN_EMAIL = "studiohappens26@gmail.com";

/**
 * Constant-time string comparison for secrets compared against user input
 * (e.g. a `?secret=` query param). A plain `!==` short-circuits on the first
 * differing byte, which leaks a timing signal an attacker could use to guess
 * the secret one byte at a time. Lengths are compared first since
 * timingSafeEqual throws on mismatched buffer lengths rather than returning
 * false.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
