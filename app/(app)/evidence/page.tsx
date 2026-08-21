import { BrainCircuit, ChartColumnBig, ScanEye } from "lucide-react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { evidenceData } from "@/lib/mock-data";

export default function EvidencePage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Explainable AI evidence"
        title="Caregiver-safe evidence views for Grad-CAM, SHAP, and LIME."
        description="Technical methods are available, but softened behind explanatory language and optional detail so the interface remains trustworthy and approachable."
      />

      <div className="grid gap-6 xl:grid-cols-3">
        {[
          { icon: ScanEye, title: "Grad-CAM", text: evidenceData[0].description, tone: "from-[#20345d] to-[#4f699d]" },
          { icon: ChartColumnBig, title: "SHAP", text: evidenceData[1].description, tone: "from-[#87c8c1] to-[#c8ece6]" },
          { icon: BrainCircuit, title: "LIME", text: evidenceData[2].description, tone: "from-[#e9d8f7] to-[#f6e8ff]" }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="overflow-hidden p-6">
              <div className={`rounded-[28px] bg-gradient-to-br ${item.tone} p-8 text-white`}>
                <Icon className="h-10 w-10" />
                <h2 className="mt-10 text-3xl font-semibold">{item.title}</h2>
                <p className="mt-4 text-sm leading-6 text-white/85">{item.text}</p>
              </div>
              <details className="mt-6 rounded-[24px] bg-slate-50 p-5">
                <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900">How this analysis works</summary>
                <p className="mt-4 text-sm leading-6 text-slate-600">
                  {item.title} is presented as supportive evidence for behavioural observations. The prototype keeps technical language tucked into expandable sections and never turns these signals into a medical decision.
                </p>
              </details>
            </Card>
          );
        })}
      </div>

      <Card className="p-6">
        <Pill tone="navy">Feature importance</Pill>
        <h3 className="mt-4 text-2xl font-semibold text-slate-950">What most influenced this observation</h3>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            ["Prompt-response timing", "31%"],
            ["Visual attention windows", "24%"],
            ["Shared object engagement", "18%"],
            ["Transition movement bursts", "12%"]
          ].map(([label, value]) => (
            <div key={label} className="rounded-[24px] bg-white/85 p-5">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
