"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName, email, password }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error?.message ?? "Unable to create account."); return; }
      router.push("/dashboard");
    } catch { setError("Unable to reach the registration service. Please try again."); }
    finally { setIsSubmitting(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-4 py-6"><div className="surface border-soft shadow-premium w-full max-w-2xl rounded-[36px] p-8 sm:p-10"><p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Create caregiver account</p><h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">Start a guided observation workspace.</h1><form className="mt-8 space-y-4" onSubmit={register}>
    <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Full name</span><input required autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3" /></label>
    <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Email address</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3" /></label>
    <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Password</span><input required minLength={12} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3" /><span className="mt-2 block text-xs text-slate-500">Use at least 12 characters.</span></label>
    <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Confirm password</span><input required minLength={12} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3" /></label>
    {error ? <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p> : null}
    <button disabled={isSubmitting} className="dark-surface flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Creating account..." : "Create account"}<ArrowRight className="h-4 w-4" /></button>
  </form><p className="mt-6 text-center text-sm text-slate-600">Already have an account? <Link href="/" className="font-semibold text-slate-900">Sign in</Link></p></div></main>;
}
