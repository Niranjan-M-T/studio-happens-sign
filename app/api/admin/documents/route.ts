import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { adminAgencyContext, pathPrefix } from "@/lib/agency";
import { insertDocument, sumFileSizeForAgency } from "@/lib/db";
import { saveObject } from "@/lib/storage";
import { MAX_FILE_BYTES, STORAGE_LIMIT_BYTES, ALLOWED_MIME_TYPES } from "@/lib/limits";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";

export const runtime = "nodejs";

/**
 * Upload a PDF and create its document row in one request. Enforces the
 * per-file size cap, MIME type, and (for non-super-admin agencies) a 250 MB
 * total storage quota.
 */
export async function POST(req: NextRequest) {
  const ctx = await adminAgencyContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Only PDF files are accepted." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    const maxMB = Math.round(MAX_FILE_BYTES / 1024 / 1024);
    return NextResponse.json(
      { error: `That file is too large. The limit is ${maxMB} MB per document.` },
      { status: 413 },
    );
  }

  const title = (String(form?.get("title") ?? "").trim() || "Untitled document").slice(0, 200);
  const numPagesRaw = Number(form?.get("numPages"));
  const numPages = Number.isFinite(numPagesRaw) ? Math.max(1, Math.floor(numPagesRaw)) : 1;

  if (ctx.agency.email !== SUPER_ADMIN_EMAIL) {
    const usedBytes = sumFileSizeForAgency(ctx.scopeAgencyId);
    if (usedBytes + file.size > STORAGE_LIMIT_BYTES) {
      const usedMB = (usedBytes / 1024 / 1024).toFixed(1);
      return NextResponse.json(
        { error: `Storage limit reached (${usedMB} MB / 250 MB used). Delete old documents to free up space.` },
        { status: 413 },
      );
    }
  }

  const id = randomUUID();
  const path = `${pathPrefix(ctx.scopeAgencyId)}originals/${id}.pdf`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await saveObject(path, bytes);

  insertDocument({
    id,
    agency_id: ctx.scopeAgencyId,
    title,
    storage_path: path,
    num_pages: numPages,
    file_size_bytes: bytes.byteLength,
    status: "draft",
  });

  return NextResponse.json({ id });
}
