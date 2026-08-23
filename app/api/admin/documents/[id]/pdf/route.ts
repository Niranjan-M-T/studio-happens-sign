import { NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency } from "@/lib/db";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

// Streams the original PDF to the admin editor (cookie-gated by the proxy).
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
  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const bytes = await readObject(doc.storage_path);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
    },
  });
}
