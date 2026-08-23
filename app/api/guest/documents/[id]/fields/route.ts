import { NextRequest, NextResponse } from "next/server";
import { GUEST_AGENCY_ID } from "@/lib/agency";
import { getGuestSession } from "@/lib/guest-session";
import { getDocumentForGuest, replaceFields } from "@/lib/db";
import type { FieldInput } from "@/lib/types";

export const runtime = "nodejs";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = await getGuestSession();
  if (!sessionId) return NextResponse.json({ error: "No guest session." }, { status: 401 });

  const { id } = await params;
  const doc = getDocumentForGuest(id, sessionId, GUEST_AGENCY_ID);
  if (!doc) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (doc.status === "signed") return NextResponse.json({ error: "Document is already signed." }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as { fields?: FieldInput[] };
  const fields = body.fields ?? [];

  replaceFields(id, fields);

  return NextResponse.json({ ok: true });
}
