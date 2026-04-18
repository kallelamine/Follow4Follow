"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AppNav } from "@/components/AppNav";

type Row = {
  email: string;
  credits: number;
  level: number;
  totalEarned: number;
  streakDays: number;
};

export default function LeaderboardPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Row[]>("/gamification/leaderboard")
      .then(setRows)
      .catch(() => setError("Could not load leaderboard"));
  }, []);

  return (
    <div className="min-h-screen">
      <AppNav />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-black text-white">Leaderboard</h1>
        <p className="mt-2 text-sm text-slate-400">Top earners this season — stay fair, stay fast.</p>
        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-700 bg-[#1E293B]">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Earned</th>
                <th className="px-4 py-3">Streak</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.email + i} className="border-t border-slate-800">
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-4 py-3 font-semibold text-white">{r.email}</td>
                  <td className="px-4 py-3 text-[#9333EA]">{r.level}</td>
                  <td className="px-4 py-3 text-[#FACC15]">{r.totalEarned}</td>
                  <td className="px-4 py-3 text-emerald-300">{r.streakDays}d</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
