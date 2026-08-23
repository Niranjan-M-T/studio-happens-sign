import { NextRequest, NextResponse } from "next/server";
import { GUEST_AGENCY_ID } from "@/lib/agency";
import { getGuestSession } from "@/lib/guest-session";
import { getDocumentForGuest } from "@/lib/db";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = await getGuestSession();
  if (!sessionId) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const doc = getDocumentForGuest(id, sessionId, GUEST_AGENCY_ID);
  if (!doc) return new NextResponse("Not found", { status: 404 });

  const bytes = await readObject(doc.storage_path);
  return new NextResponse(bytes, {
    headers: { "Content-Type": "application/pdf" },
  });
}
