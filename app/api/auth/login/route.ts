import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { getAgencyByEmail } from "@/lib/db";
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Log an agency in by checking the password against their stored bcrypt hash. */
export async function POST(req: NextRequest) {
  // 10 attempts per IP per 15 minutes slows down password guessing.
  const rl = rateLimit(`login:${clientIp(req)}`, 10, 15 * 60 * 1000);
  if (!rl.ok) return tooManyRequests(rl);

  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";

  const agency = email ? getAgencyByEmail(email) : null;
  const ok = !!agency && password.length > 0 && (await bcrypt.compare(password, agency.password_hash));
  if (!ok || !agency) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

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
