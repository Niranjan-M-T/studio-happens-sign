import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionAgency } from "@/lib/agency";
import { deleteAgency, listDocumentsForAgency, deleteDocument } from "@/lib/db";
import { removeObjects } from "@/lib/storage";
import { SESSION_COOKIE } from "@/lib/session";

export const runtime = "nodejs";

/** Delete the logged-in agency's account: its documents, files, and the row itself. */
export async function DELETE() {
  const agency = await getSessionAgency();
  if (!agency) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = listDocumentsForAgency(agency.id);
  await removeObjects(docs.flatMap((d) => [d.storage_path, d.signed_storage_path])).catch(() => {});
  for (const d of docs) deleteDocument(d.id);
  deleteAgency(agency.id);

  const jar = await cookies();
  jar.delete(SESSION_COOKIE);

  return NextResponse.json({ ok: true });
}
