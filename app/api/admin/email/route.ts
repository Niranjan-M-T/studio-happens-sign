import { NextRequest, NextResponse } from "next/server";
import { getSessionAgency } from "@/lib/agency";
import { getAgencyByEmail, updateAgency } from "@/lib/db";

export const runtime = "nodejs";

/** Change the logged-in agency's login email. */
export async function PUT(req: NextRequest) {
  const agency = await getSessionAgency();
  if (!agency) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  const existing = getAgencyByEmail(email);
  if (existing && existing.id !== agency.id) {
    return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
  }

  updateAgency(agency.id, { email });
  return NextResponse.json({ ok: true });
}
