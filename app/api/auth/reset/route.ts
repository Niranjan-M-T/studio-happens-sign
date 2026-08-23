import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getAgencyByEmail, updateAgency } from "@/lib/db";
import { verifyOtp } from "@/lib/otp";
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Verify a password-reset OTP and set a new password, signing the agency in. */
export async function POST(req: NextRequest) {
  const rl = rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000);
  if (!rl.ok) return tooManyRequests(rl);

  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    otp?: string;
    newPassword?: string;
  };
  const email = body.email?.trim().toLowerCase() ?? "";
  const otp = body.otp?.trim() ?? "";
  const newPassword = body.newPassword ?? "";

  if (!otp) {
    return NextResponse.json({ error: "Verification code is required." }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const agency = getAgencyByEmail(email);
  if (!agency) {
    return NextResponse.json({ error: "Invalid or expired code. Request a new one." }, { status: 400 });
  }

  const valid = await verifyOtp(email, otp, "password_reset");
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid or expired code. Request a new one." },
      { status: 400 },
    );
  }

  const password_hash = await bcrypt.hash(newPassword, 12);
  updateAgency(agency.id, { password_hash });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(agency.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return NextResponse.json({ ok: true });
}
