import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-6">
      <div className="surface border-soft shadow-premium w-full max-w-2xl rounded-[36px] p-8 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Create caregiver account</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">Start a guided observation workspace.</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3" placeholder="Full name" />
          <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3" placeholder="Email address" />
          <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3" placeholder="Phone number" />
          <input className="rounded-2xl border border-slate-200 bg-white px-4 py-3" placeholder="Preferred language" defaultValue="English / Hindi" />
        </div>
        <div className="mt-4 rounded-[24px] bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          The prototype uses fictional data and mock authentication. In the real product, privacy consent and data controls would be captured during onboarding.
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className="dark-surface flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white">
            Continue to dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/" className="flex items-center justify-center rounded-2xl bg-white px-5 py-4 text-sm font-semibold text-slate-800">
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
