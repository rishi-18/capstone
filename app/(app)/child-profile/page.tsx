import Link from "next/link";
import { ArrowRight, NotebookPen, Shield, UserRound } from "lucide-react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { childrenProfiles } from "@/lib/mock-data";

export default function ChildProfilePage() {
  const child = childrenProfiles[0];

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Child profile"
        title="Keep personal details, observation context, and support notes in one place."
        description="The profile frames each observation with language preferences, support plans, and caregiver notes so results feel grounded and actionable."
        action={
          <Link href="/upload" className="dark-surface rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
            Continue to upload
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-[24px] bg-slate-900 p-4 text-white">
              <UserRound className="h-8 w-8" />
            </div>
            <div>
              <Pill tone="navy">Primary child</Pill>
              <h2 className="mt-3 text-3xl font-semibold text-slate-950">{child.name}</h2>
              <p className="mt-2 text-sm text-slate-600">{child.age} • {child.language}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              ["Preferred caregiver", "Ritika Sharma"],
              ["Observation routine", "Weekly guided play"],
              ["Comfort items", "Blue puzzle, picture cards"],
              ["Last profile update", "20 Aug 2026"]
            ].map(([label, value]) => (
              <div key={label} className="rounded-[22px] bg-slate-50 p-4">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <NotebookPen className="h-6 w-6 text-slate-900" />
            <div>
              <h3 className="text-2xl font-semibold text-slate-950">Observation context</h3>
              <p className="mt-1 text-sm text-slate-600">Use caregiver notes to explain routines, triggers, and preferred engagement styles.</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            {[
              ["Recent caregiver note", "Aarav responds best when prompts begin with familiar visual cards and a short settling period."],
              ["Support plan", child.supportPlan],
              ["Communication snapshot", "Responds well to simple bilingual prompts and visual demonstrations."],
              ["Environment notes", "Low-noise room, natural light, seated floor play layout."]
            ].map(([label, value]) => (
              <div key={label} className="rounded-[24px] bg-white/85 p-5">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-3 text-sm leading-6 text-slate-700">{value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-slate-900" />
          <div>
            <h3 className="text-2xl font-semibold text-slate-950">Privacy and consent snapshot</h3>
            <p className="mt-1 text-sm text-slate-600">Caregiver-facing transparency about how uploaded media and observation summaries are handled.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            "Uploads are framed as behavioural observations for educational use.",
            "No diagnosis labels or autism probability scores are shown anywhere in the workflow.",
            "Caregivers can review security, notifications, and data preferences in settings."
          ].map((item) => (
            <div key={item} className="rounded-[24px] bg-slate-50 p-5 text-sm leading-6 text-slate-700">
              {item}
            </div>
          ))}
        </div>
        <Link href="/upload" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
          Start a new upload
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Card>
    </div>
  );
}
