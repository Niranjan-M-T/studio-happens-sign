import { NextRequest, NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency, updateDocument } from "@/lib/db";
import { generateSignToken } from "@/lib/tokens";

export const runtime = "nodejs";

/** Mint (or reuse) the signing token and return the shareable link. */
export async function POST(
  req: NextRequest,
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

  let token = doc.sign_token;
  if (!token) {
    token = generateSignToken();
    const nextStatus = doc.status === "draft" ? "sent" : doc.status;
    updateDocument(id, { sign_token: token, status: nextStatus });
  }

  // Signing links are scoped by agency id so the public page can find the
  // right agency. The client rebuilds the URL from window.location.origin;
  // this default is just a fallback.
  const base = process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(req.url).origin;
  return NextResponse.json({
    token,
    agencyId: ctx.agency.id,
    url: `${base}/sign/${ctx.agency.id}/${token}`,
  });
}
