import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/" className="text-sm text-[#2563EB] hover:underline">
        ← Home
      </Link>
      <h1 className="mt-6 text-3xl font-black text-white">Terms of Service &amp; Usage Limits</h1>
      <div className="mt-6 space-y-4 text-slate-300">
        <p>
          Follow4Follow is a human-to-human attention exchange. By using the service you agree that you
          will not automate tasks, coordinate fake engagement, or attempt to circumvent session timers,
          rate limits, or fraud detection.
        </p>
        <h2 className="text-xl font-bold">Usage limits</h2>
        <ul className="list-disc pl-5">
          <li>Maximum engagement actions per hour are enforced to protect platform quality.</li>
          <li>Tasks require minimum on-page dwell time before completion.</li>
          <li>We log IP and device signals to detect abuse — suspicious accounts may be restricted.</li>
        </ul>
        <h2 className="text-xl font-bold">Third-party platforms</h2>
        <p>
          Engagement happens on external social networks. Those platforms may penalize unnatural
          behavior. You are solely responsible for complying with their rules. We provide tooling for
          human exchange — not guaranteed outcomes.
        </p>
        <h2 className="text-xl font-bold">Credits economy</h2>
        <p>
          Credits are platform points, not money. Campaign budgets are debited when you launch a
          promotion. Workers earn credits when they complete verified tasks.
        </p>
        <h2 className="text-xl font-bold">Contact</h2>
        <p>For abuse reports or account issues, contact your operator with evidence and timestamps.</p>
      </div>
    </div>
  );
}
