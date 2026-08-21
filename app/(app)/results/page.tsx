import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, FileStack, PlaySquare } from "lucide-react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { dashboardMetrics, disclaimer, evidenceData, recentSessions } from "@/lib/mock-data";

export default function ResultsPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Analysis results"
        title="A polished observation report with evidence, timeline context, and confidence framing."
        description="Results focus on behavioural observations, visual evidence, and session detail while avoiding any diagnostic score or clinical overreach."
        action={
          <div className="flex gap-3">
            <Link href="/evidence" className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900">
              View evidence
            </Link>
            <Link href="/progress" className="dark-surface rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
              Open progress
            </Link>
          </div>
        }
      />

      <Card className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Pill tone="navy">Observation summary</Pill>
            <h2 className="mt-4 text-3xl font-semibold text-slate-950">Morning Guided Play • 21 Aug 2026</h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Observed stronger prompt response timing, improved sustained attention during story-card tasks, and brief repetitive movement episodes during transitions between activities.
            </p>
          </div>
          <div className="rounded-[28px] bg-amber-50 p-5 text-sm leading-6 text-slate-700 lg:max-w-sm">
            <p className="font-semibold text-slate-900">Important</p>
            <p className="mt-2">{disclaimer}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {dashboardMetrics.map((metric) => (
            <div key={metric.label} className="rounded-[24px] bg-white/85 p-5">
              <p className="text-sm text-slate-500">{metric.label}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{metric.value}</p>
              <p className="mt-2 text-sm text-slate-600">{metric.delta} from previous observed trend</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <PlaySquare className="h-6 w-6 text-slate-900" />
            <div>
              <h3 className="text-2xl font-semibold text-slate-950">Visual evidence viewer</h3>
              <p className="mt-1 text-sm text-slate-600">Frame evidence, feature importance, and session cues are grouped into a caregiver-friendly narrative.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.85fr]">
            <div className="rounded-[28px] bg-slate-900 p-6 text-white">
              <p className="text-sm text-slate-300">Highlighted frame</p>
              <div className="mt-4 rounded-[24px] bg-[linear-gradient(135deg,#314c80,#87c8c1)] p-10">
                <div className="rounded-[22px] border border-white/30 bg-white/12 p-6 text-center text-sm text-white/85">
                  Caregiver-facing frame preview
                  <br />
                  Focus region overlay with motion cues
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-300">Most of the model attention was centred around face-to-caregiver alignment and prompt response windows.</p>
            </div>
            <div className="space-y-4">
              {evidenceData.map((item) => (
                <div key={item.title} className="rounded-[24px] bg-slate-50 p-5">
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <FileStack className="h-6 w-6 text-slate-900" />
            <div>
              <h3 className="text-2xl font-semibold text-slate-950">Session timeline & explanations</h3>
              <p className="mt-1 text-sm text-slate-600">Expandable explanation blocks keep the top-level report calm while technical detail stays optional.</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            {recentSessions.map((session) => (
              <details key={session.id} className="rounded-[24px] bg-white/85 p-5">
                <summary className="cursor-pointer list-none">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{session.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{session.date}</p>
                    </div>
                    <Pill>{session.id}</Pill>
                  </div>
                </summary>
                <p className="mt-4 text-sm leading-6 text-slate-600">{session.summary}</p>
                <div className="mt-4 rounded-[20px] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  How this analysis works: explainability summaries combine motion, gaze, and timing features into a behavioural observation report without presenting a diagnosis or medical recommendation.
                </div>
              </details>
            ))}
          </div>
          <Link href="/evidence" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            Explore feature importance
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-3">
          <ChartNoAxesCombined className="h-6 w-6 text-slate-900" />
          <div>
            <h3 className="text-2xl font-semibold text-slate-950">Observation explanations</h3>
            <p className="mt-1 text-sm text-slate-600">These sections translate model outputs into plain-language observation cues for caregivers.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            "Attention Stability increased when visual prompts were introduced gradually and paired with familiar objects.",
            "Gaze Observation remained strongest during guided turn-taking, and varied more during free exploration.",
            "Repetitive Movement observations were concentrated during transitions, which lowered confidence in those short intervals."
          ].map((item) => (
            <div key={item} className="rounded-[24px] bg-slate-50 p-5 text-sm leading-6 text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
