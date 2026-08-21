import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { disclaimer } from "@/lib/mock-data";

export default function LoginPage() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="surface border-soft shadow-premium rounded-[36px] p-8 sm:p-10 lg:p-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Intelligent Autism Screening & Support Platform</p>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
              Behavioural observations designed for calm, informed caregiver follow-through.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              A premium prototype experience for upload, explainable observations, progress review, educational guidance, and local support discovery.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: ShieldCheck, title: "Privacy-first framing", text: "Clear data controls, security settings, and educational-only outputs." },
              { icon: Sparkles, title: "Explainable evidence", text: "Grad-CAM, SHAP, and LIME summaries tucked behind simple caregiver language." },
              { icon: CheckCircle2, title: "End-to-end flow", text: "From login to upload, results, trends, assistant, and resources." }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-[28px] bg-white/85 p-5 shadow-sm">
                  <Icon className="h-8 w-8 text-slate-900" />
                  <h2 className="mt-5 text-lg font-semibold text-slate-900">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 rounded-[28px] bg-slate-900 p-6 text-sm leading-6 text-slate-200">
            <p className="font-semibold text-white">Responsible AI requirement</p>
            <p className="mt-2">{disclaimer}</p>
          </div>
        </section>

        <section className="surface border-soft shadow-premium rounded-[36px] p-8 sm:p-10 lg:p-12">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Welcome back</p>
              <h2 className="mt-1 text-3xl font-semibold text-slate-950">Caregiver sign in</h2>
            </div>
            <div className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white">Demo</div>
          </div>

          <form className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
              <input className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400" defaultValue="caregiver@demo.app" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Password</span>
              <input type="password" className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400" defaultValue="prototype" />
            </label>
            <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <input type="checkbox" defaultChecked />
              Keep me signed in on this trusted device
            </label>
            <Link
              href="/dashboard"
              className="dark-surface flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Enter caregiver workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </form>

          <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
            <span>New to the platform?</span>
            <Link href="/register" className="font-semibold text-slate-900">
              Create account
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
