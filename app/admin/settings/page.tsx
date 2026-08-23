import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionAgency } from "@/lib/agency";
import { sumFileSizeForAgency } from "@/lib/db";
import SettingsForm from "@/components/SettingsForm";
import LogoutButton from "@/components/LogoutButton";
import { SUPER_ADMIN_EMAIL } from "@/lib/constants";

export const dynamic = "force-dynamic";

const STORAGE_LIMIT_BYTES = 250 * 1024 * 1024;

export default async function SettingsPage() {
  const agency = await getSessionAgency();
  if (!agency) redirect("/admin/login");

  const isSuperAdmin = agency.email === SUPER_ADMIN_EMAIL;
  const usedBytes = sumFileSizeForAgency(agency.id);

  return (
    <main className="min-h-screen bg-ink text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="font-display text-xl tracking-tight">STUDIO HAPPENS</h1>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
              Sign · Settings
            </p>
          </div>
          <div className="flex items-center gap-5">
            <Link
              href="/admin"
              className="text-sm font-semibold text-white/60 hover:text-white"
            >
              Dashboard →
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8">
        <SettingsForm
          email={agency.email}
          name={agency.name}
          hasResendKey={!!agency.resend_key_enc}
          resendFrom={agency.resend_from ?? ""}
          alwaysCc={agency.always_cc ?? ""}
          signaturePng={agency.signature_png}
          usedBytes={usedBytes}
          limitBytes={isSuperAdmin ? null : STORAGE_LIMIT_BYTES}
        />
      </div>
    </main>
  );
}
