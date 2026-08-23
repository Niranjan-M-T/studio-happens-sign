import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { GUEST_AGENCY_ID, pathPrefix } from "@/lib/agency";
import { getOrCreateGuestSession } from "@/lib/guest-session";
import { insertDocument } from "@/lib/db";
import { saveObject } from "@/lib/storage";
import { MAX_FILE_BYTES, ALLOWED_MIME_TYPES } from "@/lib/limits";
import { rateLimit, clientIp, tooManyRequests } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** Upload a guest PDF and create its document row in one request. */
export async function POST(req: NextRequest) {
  // Guest mode is unauthenticated, so cap document creation per IP (20/hr) to
  // stop someone scripting it to flood shared storage.
  const rl = rateLimit(`guest-doc:${clientIp(req)}`, 20, 60 * 60 * 1000);
  if (!rl.ok) return tooManyRequests(rl);

  const sessionId = await getOrCreateGuestSession();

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

  const id = randomUUID();
  const path = `${pathPrefix(GUEST_AGENCY_ID)}originals/${id}.pdf`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await saveObject(path, bytes);

  insertDocument({
    id,
    agency_id: GUEST_AGENCY_ID,
    guest_session_id: sessionId,
    title,
    storage_path: path,
    num_pages: numPages,
    file_size_bytes: bytes.byteLength,
    status: "draft",
  });

  return NextResponse.json({ id });
}
