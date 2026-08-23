import { NextRequest, NextResponse } from "next/server";
import { deleteDocumentsOlderThan, getAgencyByEmail } from "@/lib/db";
import { removeObjects } from "@/lib/storage";
import { SUPER_ADMIN_EMAIL, safeEqual } from "@/lib/constants";

export const runtime = "nodejs";

const THIRTY_DAYS_AGO = () =>
  new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

/**
 * Deletes documents older than 30 days (guest docs and every agency's docs,
 * excluding the super admin's own account).
 *
 * Protect with CLEANUP_SECRET env or Render cron IP allowlist.
 * Call daily from cron-job.org: GET /api/cleanup?secret=YOUR_SECRET
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CLEANUP_SECRET;
  if (secret) {
    const provided = req.nextUrl.searchParams.get("secret") ?? "";
    if (!safeEqual(provided, secret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const cutoff = THIRTY_DAYS_AGO();
  const superAgency = getAgencyByEmail(SUPER_ADMIN_EMAIL);

  const old = deleteDocumentsOlderThan(cutoff, superAgency?.id);
  const paths = old.flatMap((d) => [d.storage_path, d.signed_storage_path]);
  await removeObjects(paths).catch(() => {});

  return NextResponse.json({
    ok: true,
    deleted: old.length,
    cutoff,
    ran_at: new Date().toISOString(),
  });
}
