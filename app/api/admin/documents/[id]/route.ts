import { NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency, deleteDocument } from "@/lib/db";
import { removeObjects } from "@/lib/storage";

export const runtime = "nodejs";

/** Delete a document: its stored PDFs, fields (cascade), and the row. */
export async function DELETE(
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

  // Best-effort storage cleanup; don't block the row delete if it fails.
  try {
    await removeObjects([doc.storage_path, doc.signed_storage_path]);
  } catch (err) {
    console.error("[delete] storage cleanup failed:", err);
  }

  // signature_fields rows are removed by the ON DELETE CASCADE foreign key.
  deleteDocument(id);

  return NextResponse.json({ ok: true });
}
