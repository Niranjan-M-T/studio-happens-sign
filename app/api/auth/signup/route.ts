import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { getAgencyByEmail, insertAgency } from "@/lib/db";
import { verifyOtp } from "@/lib/otp";
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Create a new agency account after OTP verification, and sign it in. */
export async function POST(req: NextRequest) {
  // 10 account creations per IP per hour.
  const rl = rateLimit(`signup:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!rl.ok) return tooManyRequests(rl);

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    password?: string;
    otp?: string;
  };

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const otp = body.otp?.trim() ?? "";

  if (name.length < 2) {
    return NextResponse.json({ error: "Agency name must be at least 2 characters." }, { status: 400 });
  }
  if (!email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }
  if (!otp) {
    return NextResponse.json({ error: "Verification code is required." }, { status: 400 });
  }

  const valid = await verifyOtp(email, otp, "signup");
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid or expired code. Request a new one." },
      { status: 400 },
    );
  }

  if (getAgencyByEmail(email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const id = randomUUID();
  const password_hash = await bcrypt.hash(password, 12);
  insertAgency({ id, email, password_hash, name });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  return NextResponse.json({ ok: true });
}
