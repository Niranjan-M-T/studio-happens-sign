import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionAgency } from "@/lib/agency";
import { listDocumentsForAgency } from "@/lib/db";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";
import StatusBadge from "@/components/StatusBadge";
import UploadButton from "@/components/UploadButton";
import LogoutButton from "@/components/LogoutButton";
import DeleteButton from "@/components/DeleteButton";
import RepoFooter from "@/components/RepoFooter";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const agency = await getSessionAgency();
  if (!agency) redirect("/admin/login");
  const isSuperAdmin = agency.email === SUPER_ADMIN_EMAIL;

  const docs = listDocumentsForAgency(agency.id);

  return (
    <main className="min-h-screen bg-ink text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="font-display text-xl tracking-tight">
              STUDIO HAPPENS
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
              Sign · Admin
            </p>
          </div>
          <div className="flex items-center gap-5">
            {isSuperAdmin && (
              <Link
                href="/admin/super"
                className="text-sm font-semibold text-accent hover:text-accent-bright"
              >
                Super Admin
              </Link>
            )}
            <Link
              href="/admin/settings"
              className="text-sm font-semibold text-white/60 hover:text-white"
            >
              Settings
            </Link>
            <UploadButton />
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8">
        {docs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center">
            <p className="text-white/70">No documents yet.</p>
            <p className="mt-1 text-sm text-white/40">
              Upload a PDF to place a signature field and share a signing link.
            </p>
            <div className="mt-6 flex justify-center">
              <UploadButton />
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
            {docs.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center gap-4 bg-white/[0.02] px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/documents/${doc.id}`}
                    className="truncate font-semibold hover:text-accent-bright"
                  >
                    {doc.title}
                  </Link>
                  <p className="text-xs text-white/40">
                    {new Date(doc.created_at).toLocaleString()}
                    {doc.signer_name ? ` · signed by ${doc.signer_name}` : ""}
                  </p>
                </div>
                <StatusBadge status={doc.status} />
                <Link
                  href={`/admin/documents/${doc.id}`}
                  className="rounded-md border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
                >
                  Open
                </Link>
                {doc.status === "signed" && (
                  <a
                    href={`/api/admin/documents/${doc.id}/signed`}
                    className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-deep"
                  >
                    Download
                  </a>
                )}
                <DeleteButton docId={doc.id} title={doc.title} />
              </li>
            ))}
          </ul>
        )}

        <RepoFooter />
      </div>
    </main>
  );
}
