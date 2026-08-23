import "server-only";
import { otpRateLimited, insertOtp, consumeOtp } from "./db";

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MS = 60 * 1000;
const RESEND_API_URL = "https://api.resend.com/emails";

export type OtpPurpose = "signup" | "password_change" | "password_reset";

/**
 * Generate a 6-digit OTP, store it, and send it via Resend.
 * Throws if a code was already sent in the last 60 seconds.
 */
export async function sendOtp(email: string, purpose: OtpPurpose): Promise<void> {
  if (otpRateLimited(email, purpose, RATE_LIMIT_MS)) {
    throw new Error("Wait a minute before requesting a new code.");
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAtISO = new Date(Date.now() + OTP_TTL_MS).toISOString();
  insertOtp({ email, code, purpose, expiresAtISO });

  await deliverOtp(email, code, purpose);
}

/** Verify a code. Returns true and deletes the row on success. */
export async function verifyOtp(
  email: string,
  code: string,
  purpose: OtpPurpose,
): Promise<boolean> {
  return consumeOtp(email, code.trim(), purpose);
}

async function deliverOtp(email: string, code: string, purpose: OtpPurpose): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set — cannot send verification email.");

  const from =
    process.env.RESEND_FROM ?? "Studio Happens Sign <onboarding@resend.dev>";

  const isSignup = purpose === "signup";
  const isReset = purpose === "password_reset";
  const subject = isSignup
    ? "Your verification code"
    : isReset
      ? "Reset your password"
      : "Confirm your password change";
  const heading = isSignup ? "Verify your email" : isReset ? "Reset your password" : "Password change request";
  const body = isSignup
    ? "Use this code to verify your email and finish creating your account:"
    : isReset
      ? "Use this code to reset your password:"
      : "Use this code to confirm you want to change your password:";

  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
      <h2 style="margin:0 0 8px;font-size:20px">Studio Happens Sign — ${heading}</h2>
      <p style="color:#444;margin:0 0 20px">${body}</p>
      <div style="display:inline-block;background:#f4f4f4;border-radius:8px;padding:16px 32px;
                  font-size:40px;font-weight:700;letter-spacing:0.25em;color:#111">
        ${code}
      </div>
      <p style="color:#888;font-size:13px;margin:20px 0 0">
        This code expires in 5 minutes.
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>`;

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [email], subject, html }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Resend error ${res.status}: ${text}`);
  }
}
