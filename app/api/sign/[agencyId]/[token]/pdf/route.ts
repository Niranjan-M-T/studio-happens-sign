import { NextResponse } from "next/server";
import { getAgencyContext } from "@/lib/agency";
import { getDocumentByToken } from "@/lib/db";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

// Streams the original PDF to the (public) signing page, gated by the token.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ agencyId: string; token: string }> },
) {
  const { agencyId, token } = await params;
  const ctx = await getAgencyContext(agencyId);
  if (!ctx) {
    return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  }
  const doc = getDocumentByToken(token);
  if (!doc || doc.agency_id !== ctx.scopeAgencyId) {
    return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  }

  const bytes = await readObject(doc.storage_path);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
    },
  });
}
