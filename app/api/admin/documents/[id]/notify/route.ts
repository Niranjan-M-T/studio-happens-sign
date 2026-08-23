import { NextRequest, NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency, updateDocument } from "@/lib/db";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEmails(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    ),
  ).filter((e) => EMAIL_RE.test(e));
}

/** Save the comma-separated list of addresses to notify once this document is signed. */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await adminAgencyContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  if (!getDocumentForAgency(id, ctx.scopeAgencyId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as { emails?: string };
  const raw = body.emails ?? "";
  const emails = parseEmails(raw);
  if (raw.trim().length > 0 && emails.length === 0) {
    return NextResponse.json({ error: "No valid email addresses found." }, { status: 400 });
  }

  updateDocument(id, { notify_emails: emails.length ? emails.join(",") : null });

  return NextResponse.json({ emails });
}
