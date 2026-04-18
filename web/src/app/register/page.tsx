import { Suspense } from "react";
import { RegisterForm } from "./RegisterForm";

export default function RegisterPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
