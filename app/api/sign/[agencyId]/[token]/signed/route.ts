import { NextResponse } from "next/server";
import { getAgencyContext } from "@/lib/agency";
import { getDocumentByToken } from "@/lib/db";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

// Lets the signer download their own signed copy, gated by the same token.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ agencyId: string; token: string }> },
) {
  const { agencyId, token } = await params;
  const ctx = await getAgencyContext(agencyId);
  if (!ctx) {
    return NextResponse.json({ error: "Not signed yet." }, { status: 404 });
  }
  const doc = getDocumentByToken(token);
  if (!doc || doc.agency_id !== ctx.scopeAgencyId || !doc.signed_storage_path) {
    return NextResponse.json({ error: "Not signed yet." }, { status: 404 });
  }

  const bytes = await readObject(doc.signed_storage_path);
  const safeName = (doc.title || "document").replace(/[^a-z0-9-_ ]/gi, "_");
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName} (signed).pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
