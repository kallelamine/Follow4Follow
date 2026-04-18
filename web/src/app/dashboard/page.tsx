"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { AppNav } from "@/components/AppNav";
import { CreditDisplay } from "@/components/CreditDisplay";
import { TaskPanel } from "@/components/TaskPanel";
import { Button } from "@/components/ui/Button";

type Balance = {
  credits: number;
  level: number;
  streakDays: number;
  totalEarned: number;
  totalSpent: number;
  referralCode: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [balance, setBalance] = useState<Balance | null>(null);
  const [dailyMsg, setDailyMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const b = await api<Balance>("/user/balance");
      setBalance(b);
    } catch {
      clearToken();
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    void refresh();
  }, [router, refresh]);

  async function claimDaily() {
    setDailyMsg(null);
    try {
      const res = await api<{ credits: number; bonus: number; streak: number }>("/gamification/daily", {
        method: "POST",
      });
      setBalance((prev) => (prev ? { ...prev, credits: res.credits } : prev));
      setDailyMsg(`Claimed +${res.bonus} credits · streak ${res.streak} days`);
    } catch (e) {
      setDailyMsg(e instanceof ApiError ? e.message : "Could not claim");
    }
  }

  if (loading || !balance) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-400">
        Loading your HQ…
      </div>
    );
  }

  const levelProgress = Math.min(100, (balance.totalEarned % 500) / 5);

  return (
    <div className="min-h-screen">
      <AppNav />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white">Dashboard</h1>
            <p className="text-sm text-slate-400">Credits → dopamine → repeat (responsibly)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={claimDaily}>
              Daily reward
            </Button>
            <Button variant="primary" onClick={() => router.push("/promote")}>
              Promote
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                clearToken();
                router.replace("/login");
              }}
            >
              Log out
            </Button>
          </div>
        </div>

        {dailyMsg && (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">
            {dailyMsg}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-1">
            <CreditDisplay value={balance.credits} />
            <div className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-4">
              <div className="flex items-center justify-between text-sm text-slate-400">
                <span>Level {balance.level}</span>
                <span className="text-[#9333EA]">Next tier</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9333EA] to-[#2563EB]"
                  style={{ width: `${levelProgress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Streak: {balance.streakDays} days · Earned {balance.totalEarned} · Spent{" "}
                {balance.totalSpent}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Referral code:{" "}
                <span className="font-mono text-[#FACC15]">{balance.referralCode}</span>
              </p>
            </div>
          </div>
          <div className="lg:col-span-2">
            <TaskPanel
              onCreditsChange={(c) =>
                setBalance((prev) => (prev ? { ...prev, credits: c } : prev))
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
