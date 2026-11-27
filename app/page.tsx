"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { disclaimer } from "@/lib/mock-data";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error?.message ?? "Unable to sign in."); return; }
      router.push("/dashboard");
    } catch { setError("Unable to reach the sign-in service. Please try again."); }
    finally { setIsSubmitting(false); }
  }

  return <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8"><div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
    <section className="surface border-soft shadow-premium rounded-[36px] p-8 sm:p-10 lg:p-14"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">INTELLIGENT AUTISM SCREENING &amp; SUPPORT PLATFORM</p><h1 className="mt-6 text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">IASP supports calm, informed caregiver follow-through.</h1><p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">A caregiver workspace for consented media, evidence-linked observations, educational guidance, and support resources.</p></div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">{[{ icon: ShieldCheck, title: "Privacy-first framing", text: "Clear consent, security settings, and educational-only outputs." }, { icon: Sparkles, title: "Evidence-linked observations", text: "Reports pair available measurements with quality limits and source evidence." }, { icon: CheckCircle2, title: "End-to-end workflow", text: "From sign-in to consent, upload, report, guidance, and resources." }].map((item) => { const Icon = item.icon; return <div key={item.title} className="rounded-[28px] bg-white/85 p-5 shadow-sm"><Icon className="h-8 w-8 text-slate-900" /><h2 className="mt-5 text-lg font-semibold text-slate-900">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p></div>; })}</div>
      <div className="mt-10 rounded-[28px] bg-slate-900 p-6 text-sm leading-6 text-slate-200"><p className="font-semibold text-white">Responsible AI requirement</p><p className="mt-2">{disclaimer}</p></div>
    </section>
    <section className="surface border-soft shadow-premium rounded-[36px] p-8 sm:p-10 lg:p-12"><p className="text-sm font-medium text-slate-500">Welcome back</p><h2 className="mt-1 text-3xl font-semibold text-slate-950">Caregiver sign in</h2><form className="mt-8 space-y-4" onSubmit={signIn}>
      <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Email</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400" /></label>
      <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400" /></label>
      {error ? <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p> : null}
      <button disabled={isSubmitting} className="dark-surface flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Signing in..." : "Enter IASP workspace"}<ArrowRight className="h-4 w-4" /></button>
    </form><div className="mt-6 flex items-center justify-between text-sm text-slate-600"><span>New to the platform?</span><Link href="/register" className="font-semibold text-slate-900">Create account</Link></div></section>
  </div></main>;
}
