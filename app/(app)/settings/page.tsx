import Link from "next/link";
import { Card, Pill, SectionHeading } from "@/components/ui";

const actionClassName = "mt-6 inline-flex w-fit items-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900";

export default function SettingsPage() {
  return <div className="space-y-6">
    <SectionHeading eyebrow="Privacy & account" title="Understand the controls that are currently active." description="This page lists working controls only; it does not display placeholder settings." />
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="flex min-h-[278px] flex-col p-6"><Pill tone="navy">Account</Pill><h2 className="mt-4 text-2xl font-semibold">Caregiver access</h2><p className="mt-3 text-sm leading-6 text-slate-600">Sessions use an HttpOnly signed cookie. Use Sign out in the navigation when you finish on a shared device.</p></Card>
      <Card className="flex min-h-[278px] flex-col p-6"><Pill tone="teal">Profiles and consent</Pill><h2 className="mt-4 text-2xl font-semibold">Profile-scoped access</h2><p className="mt-3 text-sm leading-6 text-slate-600">A media session requires an owned child profile and active consent. Withdrawn consent blocks new uploads and processing.</p><Link href="/consent" className={actionClassName}>Review consent</Link></Card>
      <Card className="flex min-h-[278px] flex-col p-6"><Pill tone="lavender">Media and reports</Pill><h2 className="mt-4 text-2xl font-semibold">Delete a session</h2><p className="mt-3 text-sm leading-6 text-slate-600">The Delete this session control in a completed report removes its local media, descriptors, jobs, and explanations. It cannot be undone.</p><Link href="/progress" className={actionClassName}>Open observation history</Link></Card>
      <Card className="flex min-h-[278px] flex-col p-6"><Pill>Current deployment note</Pill><h2 className="mt-4 text-2xl font-semibold">Local development storage</h2><p className="mt-3 text-sm leading-6 text-slate-600">This prototype uses ignored local files for data and private media. PostgreSQL, private object storage, retention policy, and backup deletion must be configured before accepting real production data.</p></Card>
    </div>
  </div>;
}
