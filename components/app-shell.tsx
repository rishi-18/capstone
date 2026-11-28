"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChartSpline, FileSearch, HeartHandshake, House, Menu, MessageSquareText, PencilLine, ScanLine, Settings, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { disclaimer } from "@/lib/mock-data";
import { SignOutButton } from "@/components/sign-out-button";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: House },
  { href: "/child-profile", label: "Child Profile", icon: UserRound },
  { href: "/consent", label: "Consent", icon: ShieldCheck },
  { href: "/upload", label: "Upload & Analyze", icon: FileSearch },
  { href: "/drawing-analysis", label: "Drawing analysis", icon: PencilLine },
  { href: "/model1-gaze", label: "Model 1 gaze", icon: ScanLine },
  { href: "/results", label: "Results", icon: ChartSpline },
  { href: "/assistant", label: "AI Assistant", icon: MessageSquareText },
  { href: "/resources", label: "Resources", icon: HeartHandshake },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen px-4 py-4 md:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[1600px] gap-4">
        <aside
          className={`surface border-soft shadow-premium fixed inset-y-4 left-4 z-40 w-[280px] rounded-[32px] p-5 transition-transform duration-300 md:static md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-[120%] md:translate-x-0"}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">IASP</p>
              <h2 className="mt-2 text-xl font-semibold text-slate-900">IASP</h2>
            </div>
            <button className="rounded-full bg-slate-100 p-2 text-slate-900 ring-1 ring-inset ring-slate-300 md:hidden" onClick={() => setOpen(false)}>
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 rounded-[24px] bg-slate-900 p-4 text-white"><p className="text-sm font-medium">IASP caregiver workspace</p><p className="mt-2 text-sm leading-6 text-slate-300">Create and select child profiles only through the secure profile area.</p></div>

          <nav className="mt-8 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${active ? "bg-slate-900 !text-white shadow-lg" : "text-slate-600 hover:bg-white/80 hover:text-slate-900"}`}
                  onClick={() => setOpen(false)}
                >
                  <Icon className={`h-4 w-4 ${active ? "!text-white" : ""}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 rounded-[24px] bg-amber-50 p-4 text-sm leading-6 text-slate-700">
            <p className="font-semibold text-slate-900">Responsible AI notice</p>
            <p className="mt-2">{disclaimer}</p>
          </div>
          <SignOutButton />
        </aside>

        <main className="flex-1 md:pl-0">
          <div className="surface border-soft shadow-premium min-h-[calc(100vh-2rem)] rounded-[32px] p-4 sm:p-6 lg:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <button className="rounded-full bg-white p-3 text-slate-900 shadow ring-1 ring-inset ring-slate-300 md:hidden" onClick={() => setOpen(true)}>
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden md:block">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Prototype Journey</p>
                <p className="mt-1 text-sm text-slate-600">Upload, observe, review evidence, and find support resources.</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <div className="hidden rounded-full bg-white px-4 py-2 text-sm text-slate-600 shadow sm:flex">English guidance</div>
                <button className="rounded-full bg-white p-3 text-slate-900 shadow ring-1 ring-inset ring-slate-300">
                  <Bell className="h-4 w-4 text-slate-700" />
                </button>
              </div>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
