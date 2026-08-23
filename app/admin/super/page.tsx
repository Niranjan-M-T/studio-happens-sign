import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionAgency } from "@/lib/agency";
import { countAgencies, listAgenciesCreatedSince, listRecentAgencies, storageStatsByAgency } from "@/lib/db";
import LogoutButton from "@/components/LogoutButton";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";

export const dynamic = "force-dynamic";

function getStats() {
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * 86400_000).toISOString();

  const counts = {
    lifetime: countAgencies(SUPER_ADMIN_EMAIL),
    year: listAgenciesCreatedSince(ago(365), SUPER_ADMIN_EMAIL).length,
    ytd: listAgenciesCreatedSince(new Date(now.getFullYear(), 0, 1).toISOString(), SUPER_ADMIN_EMAIL).length,
    month: listAgenciesCreatedSince(ago(30), SUPER_ADMIN_EMAIL).length,
    week: listAgenciesCreatedSince(ago(7), SUPER_ADMIN_EMAIL).length,
    today: listAgenciesCreatedSince(ago(1), SUPER_ADMIN_EMAIL).length,
  };

  const recent = listRecentAgencies(SUPER_ADMIN_EMAIL, 20);

  const stats = storageStatsByAgency(SUPER_ADMIN_EMAIL);
  const byId = new Map(stats.map((s) => [s.agency_id, s]));
  const storage = recent
    .map((a) => {
      const s = byId.get(a.id);
      return { agencyId: a.id, name: a.name, email: a.email, docCount: s?.doc_count ?? 0, usedBytes: s?.used_bytes ?? 0 };
    })
    .filter((a) => a.docCount > 0)
    .sort((a, b) => b.usedBytes - a.usedBytes);

  const totalStorageBytes = stats.reduce((sum, s) => sum + s.used_bytes, 0);
  const totalDocs = stats.reduce((sum, s) => sum + s.doc_count, 0);
  const agenciesWithDocs = stats.length;
  const avgStorageBytes = agenciesWithDocs > 0 ? totalStorageBytes / agenciesWithDocs : 0;

  return { counts, recent, storage, totalStorageBytes, totalDocs, avgStorageBytes };
}

export default async function SuperAdminPage() {
  const agency = await getSessionAgency();
  if (!agency) redirect("/admin/login");
  if (agency.email !== SUPER_ADMIN_EMAIL) redirect("/admin");

  const { counts, recent, storage, totalStorageBytes, totalDocs, avgStorageBytes } = getStats();

  const card = "rounded-2xl border border-white/10 bg-white/[0.02] p-5";

  return (
    <main className="min-h-screen bg-ink text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="font-display text-xl tracking-tight">STUDIO HAPPENS</h1>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
              Sign · Super Admin
            </p>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/admin" className="text-sm font-semibold text-white/60 hover:text-white">
              Dashboard
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">

        {/* Signups over time */}
        <section className={card}>
          <h2 className="text-lg font-semibold">Agency signups</h2>
          <p className="mt-1 text-sm text-white/50">Excludes your own account.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Today", value: counts.today },
              { label: "This week", value: counts.week },
              { label: "This month", value: counts.month },
              { label: "YTD", value: counts.ytd },
              { label: "Last 365 days", value: counts.year },
              { label: "All time", value: counts.lifetime },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
                <p className="text-3xl font-bold">{value}</p>
                <p className="mt-1 text-xs text-white/50">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent signups table */}
        <section className={card}>
          <h2 className="text-lg font-semibold">Recent signups</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-sm text-white/50">No other agencies have signed up yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-white/40">
                    <th className="pb-2 pr-4 font-medium">Agency</th>
                    <th className="pb-2 pr-4 font-medium">Email</th>
                    <th className="pb-2 font-medium">Signed up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {recent.map((a) => (
                    <tr key={a.id} className="text-white/70">
                      <td className="py-2.5 pr-4 font-medium text-white">{a.name}</td>
                      <td className="py-2.5 pr-4">{a.email}</td>
                      <td className="py-2.5 text-white/40">
                        {new Date(a.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Aggregate storage summary */}
        {storage.length > 0 && (
          <section className={card}>
            <h2 className="text-lg font-semibold">Storage summary</h2>
            <p className="mt-1 text-sm text-white/50">Across all agencies (excluding your account).</p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total storage used", value: `${(totalStorageBytes / 1024 / 1024).toFixed(1)} MB` },
                { label: "Avg per agency", value: `${(avgStorageBytes / 1024 / 1024).toFixed(1)} MB` },
                { label: "Total documents", value: String(totalDocs) },
                { label: "Agencies with docs", value: String(storage.length) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="mt-1 text-xs text-white/50">{label}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Per-agency storage */}
        {storage.length > 0 && (
          <section className={card}>
            <h2 className="text-lg font-semibold">Agency storage</h2>
            <p className="mt-1 text-sm text-white/50">
              250 MB limit per agency · auto-delete after 30 days.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-white/40">
                    <th className="pb-2 pr-4 font-medium">Agency</th>
                    <th className="pb-2 pr-4 font-medium">Docs</th>
                    <th className="pb-2 pr-4 font-medium">Used</th>
                    <th className="pb-2 font-medium w-40">Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {storage.map((a) => {
                    const pct = Math.min(Math.round((a.usedBytes / (250 * 1024 * 1024)) * 100), 100);
                    const barColor = pct >= 90 ? "bg-red-400" : pct >= 70 ? "bg-amber-400" : "bg-emerald-400";
                    return (
                      <tr key={a.agencyId} className="text-white/70">
                        <td className="py-2.5 pr-4">
                          <p className="font-medium text-white">{a.name}</p>
                          <p className="text-xs text-white/40">{a.email}</p>
                        </td>
                        <td className="py-2.5 pr-4">{a.docCount}</td>
                        <td className="py-2.5 pr-4 text-xs">
                          {(a.usedBytes / 1024 / 1024).toFixed(1)} MB
                        </td>
                        <td className="py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
                              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-white/40">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
