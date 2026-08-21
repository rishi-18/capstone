import { ProgressLineChart } from "@/components/charts";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { trendData } from "@/lib/mock-data";

export default function ProgressPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Progress tracking"
        title="Observed trends over time, not medical improvement labels."
        description="Charts, filters, and session comparisons help caregivers discuss patterns with professionals using careful, non-diagnostic language."
      />

      <Card className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Pill>Trend analytics</Pill>
            <h2 className="mt-4 text-2xl font-semibold text-slate-950">Attention, gaze, and repetitive movement trends</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {["Last 6 months", "All indicators", "Weekly view"].map((filter) => (
              <button key={filter} className="rounded-full bg-white px-4 py-2 text-sm text-slate-700 shadow-sm">
                {filter}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <ProgressLineChart data={trendData} />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card className="p-6">
          <Pill tone="teal">Session comparison</Pill>
          <h3 className="mt-4 text-2xl font-semibold text-slate-950">Compared with the previous guided play session</h3>
          <div className="mt-6 space-y-3">
            {[
              "Attention Stability was more consistent during structured prompts.",
              "Gaze Observation improved modestly during caregiver-led turn-taking.",
              "Repetitive Movement observations were lower but still present in transitions."
            ].map((item) => (
              <div key={item} className="rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <Pill tone="lavender">Indicator filters</Pill>
          <h3 className="mt-4 text-2xl font-semibold text-slate-950">Active observations</h3>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {["Attention Stability", "Gaze Observation", "Interaction Pattern", "Repetitive Movement"].map((item, index) => (
              <label key={item} className={`flex items-center justify-between rounded-[22px] px-4 py-4 text-sm ${index < 3 ? "bg-white" : "bg-rose-50"}`}>
                {item}
                <input type="checkbox" defaultChecked className="h-4 w-4 accent-slate-900" />
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
