"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError, api } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { Button } from "@/components/ui/Button";

export function RegisterForm() {
  const router = useRouter();
  const search = useSearchParams();
  const refDefault = search.get("ref") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referralCode, setReferralCode] = useState(refDefault);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ access_token: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          referralCode: referralCode || undefined,
        }),
        token: null,
      });
      setToken(res.access_token);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-black text-white">Create your account</h1>
      <p className="mt-2 text-sm text-slate-400">50 starter credits · referral bonuses · daily rewards</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-400">Email</label>
          <input
            className="mt-1 w-full rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-400">Password (min 8)</label>
          <input
            className="mt-1 w-full rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-400">Referral code (optional)</label>
          <input
            className="mt-1 w-full rounded-xl border border-slate-700 bg-[#1E293B] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value)}
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button variant="primary" className="w-full" disabled={loading} type="submit">
          {loading ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link className="text-[#2563EB] hover:underline" href="/login">
          Sign in
        </Link>
      </p>
    </>
  );
}
