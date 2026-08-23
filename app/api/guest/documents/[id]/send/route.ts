import { NextRequest, NextResponse } from "next/server";
import { GUEST_AGENCY_ID } from "@/lib/agency";
import { getGuestSession } from "@/lib/guest-session";
import { getDocumentForGuest, updateDocument } from "@/lib/db";
import { generateSignToken } from "@/lib/tokens";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = await getGuestSession();
  if (!sessionId) return NextResponse.json({ error: "No guest session." }, { status: 401 });

  const { id } = await params;
  const doc = getDocumentForGuest(id, sessionId, GUEST_AGENCY_ID);
  if (!doc) return NextResponse.json({ error: "Not found." }, { status: 404 });

  let token = doc.sign_token;
  if (!token) {
    token = generateSignToken();
    updateDocument(id, { sign_token: token, status: "sent" });
  }

  const base = process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin;
  return NextResponse.json({
    token,
    agencyId: GUEST_AGENCY_ID,
    url: `${base}/sign/${GUEST_AGENCY_ID}/${token}`,
  });
}
