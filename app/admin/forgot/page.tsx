"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RepoFooter from "@/components/RepoFooter";

type Step = "email" | "reset";

export default function ForgotPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const otpRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("email");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@")) { setError("Enter a valid email."); return; }

    setLoading(true);
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not send code.");
      return;
    }
    setStep("reset");
    setTimeout(() => otpRef.current?.focus(), 50);
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (otp.trim().length !== 6) { setError("Enter the 6-digit code."); return; }
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }

    setLoading(true);
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim(), newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Could not reset password.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  const inputCls =
    "mt-1.5 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-accent";

  if (step === "reset") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-6 text-white">
        <div className="w-full max-w-sm">
          <div className="mb-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-2xl">
              ✉️
            </div>
            <h1 className="mt-5 font-display text-2xl tracking-tight">Check your email</h1>
            <p className="mt-2 text-sm text-white/60">
              If an account exists for <strong>{email}</strong>, we sent a 6-digit code. Enter it below with your new password.
            </p>
          </div>

          <form onSubmit={resetPassword} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/60">
              Verification code
            </label>
            <input
              ref={otpRef}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-3 text-center text-2xl font-bold tracking-[0.4em] text-white outline-none focus:border-accent"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              autoComplete="one-time-code"
            />

            <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-white/60">
              New password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />

            {error && <p className="mt-3 text-sm text-accent-bright">{error}</p>}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="mt-5 w-full rounded-lg bg-accent py-2.5 font-semibold text-white transition hover:bg-accent-deep disabled:opacity-50 glow-accent"
            >
              {loading ? "Resetting…" : "Reset password"}
            </button>

            <div className="mt-4 flex justify-between text-sm text-white/50">
              <button
                type="button"
                onClick={() => { setStep("email"); setError(null); setOtp(""); }}
                className="hover:text-white"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={sendCode}
                disabled={loading}
                className="hover:text-white disabled:opacity-40"
              >
                Resend code
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-6 text-white">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-display text-2xl tracking-tight">Reset password</h1>
          <p className="mt-1 text-sm text-white/60">
            We&apos;ll email you a 6-digit code to reset your password.
          </p>
        </div>

        <form onSubmit={sendCode} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-white/60">
            Email
          </label>
          <input
            type="email"
            autoFocus
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
            placeholder="you@agency.com"
          />
          {error && <p className="mt-3 text-sm text-accent-bright">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-5 w-full rounded-lg bg-accent py-2.5 font-semibold text-white transition hover:bg-accent-deep disabled:opacity-50 glow-accent"
          >
            {loading ? "Sending…" : "Send reset code"}
          </button>
          <p className="mt-4 text-center text-sm text-white/50">
            <Link href="/admin/login" className="font-semibold text-accent hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>

        <RepoFooter />
      </div>
    </main>
  );
}
