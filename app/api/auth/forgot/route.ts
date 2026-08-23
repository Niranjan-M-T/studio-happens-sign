import { NextRequest, NextResponse } from "next/server";
import { getAgencyByEmail } from "@/lib/db";
import { sendOtp } from "@/lib/otp";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Send a password-reset OTP. Always responds ok — never reveals whether the email exists. */
export async function POST(req: NextRequest) {
  const ipRl = rateLimit(`forgot-ip:${clientIp(req)}`, 20, 60 * 60 * 1000);
  if (!ipRl.ok) return tooManyRequests(ipRl);

  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const emailRl = rateLimit(`forgot-email:${email}`, 5, 15 * 60 * 1000);
  if (!emailRl.ok) return tooManyRequests(emailRl);

  const agency = getAgencyByEmail(email);
  if (agency) {
    try {
      await sendOtp(email, "password_reset");
    } catch (err) {
      console.error("[auth/forgot] sendOtp failed:", err);
    }
  }

  return NextResponse.json({ ok: true });
}
