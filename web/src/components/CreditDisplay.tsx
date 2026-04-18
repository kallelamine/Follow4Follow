"use client";

import { animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export function CreditDisplay({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    const c = animate(from, value, {
      duration: 0.45,
      onUpdate: (n) => setShown(Math.round(n)),
      onComplete: () => {
        fromRef.current = value;
      },
    });
    return () => c.stop();
  }, [value]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-yellow-500/30 bg-gradient-to-br from-[#1E293B] to-[#0f172a] p-6 shadow-lg">
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[#FACC15]/10 blur-2xl" />
      <p className="text-sm font-medium text-slate-400">Balance</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-3xl">🔥</span>
        <span className="text-4xl font-black tracking-tight text-[#FACC15] tabular-nums">{shown}</span>
        <span className="text-sm font-semibold text-slate-400">credits</span>
      </div>
      <p className="mt-2 text-xs text-slate-500">Earn by helping others · Spend to grow faster</p>
    </div>
  );
}
