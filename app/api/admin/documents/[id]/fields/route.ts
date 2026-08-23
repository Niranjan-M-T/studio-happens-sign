import { NextRequest, NextResponse } from "next/server";
import { adminAgencyContext } from "@/lib/agency";
import { getDocumentForAgency, replaceFields } from "@/lib/db";
import type { FieldInput, FieldType } from "@/lib/types";

export const runtime = "nodejs";

const TYPES: FieldType[] = ["signature", "name", "date", "agency_sig"];
const num01 = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : null;

// Replace the document's placed fields with the posted set.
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

  const body = (await req.json().catch(() => ({}))) as { fields?: FieldInput[] };
  const incoming = Array.isArray(body.fields) ? body.fields : [];

  const rows: FieldInput[] = [];
  for (const f of incoming) {
    const x = num01(f.x);
    const y = num01(f.y);
    const width = num01(f.width);
    const height = num01(f.height);
    const page = Number.isFinite(f.page) ? Math.max(0, Math.floor(f.page)) : 0;
    if (
      !TYPES.includes(f.type) ||
      x === null ||
      y === null ||
      width === null ||
      height === null
    ) {
      return NextResponse.json({ error: "Invalid field data." }, { status: 400 });
    }
    rows.push({ page, type: f.type, x, y, width, height });
  }

  replaceFields(id, rows);

  return NextResponse.json({ ok: true, count: rows.length });
}
