import { NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency } from "@/lib/db";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

// Download the stamped, signed PDF.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await adminAgencyContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const doc = getDocumentForAgency(id, ctx.scopeAgencyId);
  if (!doc?.signed_storage_path) {
    return NextResponse.json({ error: "No signed copy yet." }, { status: 404 });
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
