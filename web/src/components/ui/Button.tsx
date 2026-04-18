"use client";

import clsx from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "action" | "success" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "bg-[#2563EB] hover:bg-[#1d4ed8] text-white shadow-[0_0_24px_rgba(37,99,235,0.35)]",
  action:
    "bg-[#EF4444] hover:bg-[#dc2626] text-white shadow-[0_0_28px_rgba(239,68,68,0.45)] animate-pulse-slow",
  success: "bg-[#22C55E] hover:bg-[#16a34a] text-white",
  ghost: "bg-transparent border border-slate-600 text-slate-200 hover:border-slate-400",
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; children?: ReactNode }) {
  return (
    <button
      type={type}
      {...rest}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200",
        "hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100",
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}
