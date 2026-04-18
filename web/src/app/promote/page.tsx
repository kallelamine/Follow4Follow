"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { AppNav } from "@/components/AppNav";
import { Button } from "@/components/ui/Button";

const platforms = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "youtube", label: "YouTube" },
  { id: "twitter", label: "X / Twitter" },
  { id: "other", label: "Other" },
];

const actions = [
  { id: "like", label: "Like" },
  { id: "follow", label: "Follow" },
  { id: "view", label: "View" },
];

export default function PromotePage() {
  const router = useRouter();
  const [platform, setPlatform] = useState("tiktok");
  const [actionType, setActionType] = useState("follow");
  const [targetUrl, setTargetUrl] = useState("");
  const [totalCredits, setTotalCredits] = useState(100);
  const [costPerAction, setCostPerAction] = useState(3);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!getToken()) router.replace("/login");
  }, [router]);

  const tasksPreview = costPerAction > 0 ? Math.floor(totalCredits / costPerAction) : 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      await api("/campaigns/create", {
        method: "POST",
        body: JSON.stringify({
          platform,
          actionType,
          targetUrl,
          totalCredits,
          costPerAction,
        }),
      });
      router.push("/dashboard");
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : "Could not create campaign");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <AppNav />
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-black text-white">Promote content</h1>
        <p className="mt-2 text-sm text-slate-400">
          Budget is deducted up front. Tasks are distributed to other humans — never to bots.
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-2xl border border-slate-700 bg-[#1E293B] p-6 shadow-lg">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-400">Platform</label>
              <select
                className="mt-1 w-full rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-3 text-white"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
              >
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Action</label>
              <select
                className="mt-1 w-full rounded-xl border border-slate-700 bg-[#0f172a] px-3 py-3 text-white"
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
              >
                {actions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400">Target URL</label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-700 bg-[#0f172a] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
              placeholder="https://"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-400">Total credits (budget)</label>
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-[#0f172a] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
                value={totalCredits}
                onChange={(e) => setTotalCredits(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Cost per action</label>
              <input
                type="number"
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-[#0f172a] px-4 py-3 text-white outline-none focus:border-[#2563EB]"
                value={costPerAction}
                onChange={(e) => setCostPerAction(Number(e.target.value))}
                required
              />
            </div>
          </div>
          <div className="rounded-xl border border-[#FACC15]/30 bg-[#0f172a] px-4 py-3 text-sm text-[#FACC15]">
            ≈ {tasksPreview} tasks · credits move from you → workers on each completion
          </div>
          {msg && <p className="text-sm text-emerald-300">{msg}</p>}
          <Button variant="action" className="w-full" type="submit" disabled={loading}>
            {loading ? "Creating…" : "Launch campaign"}
          </Button>
        </form>
      </div>
    </div>
  );
}
