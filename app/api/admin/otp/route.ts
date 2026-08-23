import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSessionAgency } from "@/lib/agency";
import { updateAgency } from "@/lib/db";
import { sendOtp, verifyOtp } from "@/lib/otp";

export const runtime = "nodejs";

/** POST — send an OTP to the logged-in agency's email for password-change confirmation. */
export async function POST(_req: NextRequest) {
  const agency = await getSessionAgency();
  if (!agency?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await sendOtp(agency.email, "password_change");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/otp] sendOtp failed:", err);
    return NextResponse.json({ error: "Could not send the code. Try again shortly." }, { status: 500 });
  }
}

/** PUT — verify OTP and update the password. */
export async function PUT(req: NextRequest) {
  const agency = await getSessionAgency();
  if (!agency?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { otp?: string; newPassword?: string };
  const otp = body.otp?.trim() ?? "";
  const newPassword = body.newPassword ?? "";

  if (!otp) {
    return NextResponse.json({ error: "Verification code is required." }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const valid = await verifyOtp(agency.email, otp, "password_change");
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid or expired code. Request a new one." },
      { status: 400 },
    );
  }

  const password_hash = await bcrypt.hash(newPassword, 12);
  updateAgency(agency.id, { password_hash });

  return NextResponse.json({ ok: true });
}
