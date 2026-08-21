import Link from "next/link";
import { ArrowRight, CalendarDays, CirclePlus, Sparkles } from "lucide-react";
import { TrendAreaChart } from "@/components/charts";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { childrenProfiles, dashboardMetrics, recentSessions, trendData } from "@/lib/mock-data";

export default function DashboardPage() {
  const child = childrenProfiles[0];

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Dashboard"
        title="A calm overview of the latest behavioural observations."
        description="Track the selected child, review recent sessions, and move into a new observation without exposing clinical or backend jargon."
        action={
          <Link href="/upload" className="dark-surface inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
            <CirclePlus className="h-4 w-4" />
            New observation
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Pill tone="navy">Selected child</Pill>
              <h2 className="mt-4 text-3xl font-semibold text-slate-950">{child.name}</h2>
              <p className="mt-2 text-sm text-slate-600">{child.age} • {child.language}</p>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">{child.recentObservation}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[24px] bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Recent sessions</p>
                <p className="mt-2 text-3xl font-semibold text-slate-950">{child.sessionCount}</p>
              </div>
              <div className="rounded-[24px] bg-teal-50 p-4">
                <p className="text-sm text-slate-500">Caregiver priority</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">Guided play focus</p>
              </div>
            </div>
          </div>
          <div className="mt-6">
            <TrendAreaChart data={trendData} />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <Pill tone="lavender">Latest observation</Pill>
              <h3 className="mt-4 text-2xl font-semibold text-slate-950">Morning Guided Play</h3>
            </div>
            <Sparkles className="h-8 w-8 text-slate-900" />
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            This session showed steadier visual focus during structured caregiver prompts and a more consistent response rhythm than the previous free-play observation.
          </p>
          <div className="mt-6 grid gap-3">
            {dashboardMetrics.map((metric) => (
              <div key={metric.label} className="flex items-center justify-between rounded-[20px] bg-white/85 px-4 py-4">
                <div>
                  <p className="text-sm text-slate-500">{metric.label}</p>
                  <p className="mt-1 text-xl font-semibold text-slate-950">{metric.value}</p>
                </div>
                <Pill tone={metric.tone === "navy" ? "navy" : metric.tone === "lavender" ? "lavender" : "teal"}>{metric.delta}</Pill>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <Pill>Behavioural highlights</Pill>
              <h3 className="mt-4 text-2xl font-semibold text-slate-950">What stood out this week</h3>
            </div>
            <CalendarDays className="h-7 w-7 text-slate-800" />
          </div>
          <div className="mt-6 space-y-3">
            {[
              "Longer sustained focus during story-card instructions.",
              "Improved gaze alignment when familiar toys were used.",
              "Short repetitive movement bursts appeared mostly during transitions."
            ].map((item) => (
              <div key={item} className="rounded-[22px] bg-slate-50 px-4 py-4 text-sm leading-6 text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <Pill>Recent sessions</Pill>
              <h3 className="mt-4 text-2xl font-semibold text-slate-950">Session timeline</h3>
            </div>
            <Link href="/results" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              Open report
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 space-y-4">
            {recentSessions.map((session) => (
              <div key={session.id} className="rounded-[24px] bg-white/85 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{session.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{session.date}</p>
                  </div>
                  <Pill>{session.id}</Pill>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{session.summary}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
