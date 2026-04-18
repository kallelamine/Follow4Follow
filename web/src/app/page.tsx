import Link from "next/link";

export default function Home() {
  return (
    <main className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.18),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(239,68,68,0.12),_transparent_50%)]" />
      <div className="relative">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#94A3B8]">
          Human exchange · Credits economy
        </p>
        <h1 className="mt-4 text-4xl font-black leading-tight text-white md:text-6xl">
          The marketplace of <span className="text-[#FACC15]">attention</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-[#94A3B8]">
          Help others grow. Earn credits. Promote your profiles with real engagement — timed sessions,
          fraud signals, and a closed-loop economy designed for humans, not bots.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/register"
            className="rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(37,99,235,0.35)] transition hover:scale-[1.02] hover:bg-[#1d4ed8]"
          >
            Start earning
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-slate-600 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-400"
          >
            Sign in
          </Link>
          <Link
            href="/terms"
            className="rounded-xl px-6 py-3 text-sm font-semibold text-[#9333EA] hover:underline"
          >
            Read the rules
          </Link>
        </div>
      </div>
    </main>
  );
}
