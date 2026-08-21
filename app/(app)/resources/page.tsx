import { MapPinned, Search } from "lucide-react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { resourceCards } from "@/lib/mock-data";

export default function ResourcesPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Support resources"
        title="Discover specialists, therapy centres, and educational support near the caregiver."
        description="This prototype uses fictional resources, filters, and a map-style panel to demonstrate a premium discovery experience."
      />

      <Card className="p-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto_auto]">
          <label className="flex items-center gap-3 rounded-[22px] bg-white px-4 py-4">
            <Search className="h-4 w-4 text-slate-500" />
            <input className="w-full border-none bg-transparent outline-none" placeholder="Search by city, pin code, or support type" defaultValue="Delhi NCR" />
          </label>
          {["All resources", "Within 10 km", "Caregiver friendly"].map((item) => (
            <button key={item} className="rounded-[22px] bg-slate-50 px-4 py-4 text-sm text-slate-700">
              {item}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          {resourceCards.map((resource) => (
            <Card key={resource.name} className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Pill tone="teal">{resource.type}</Pill>
                  <h2 className="mt-4 text-2xl font-semibold text-slate-950">{resource.name}</h2>
                  <p className="mt-2 text-sm text-slate-600">{resource.location} • {resource.distance}</p>
                </div>
                <Pill>{resource.distance}</Pill>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  Distance and contact information stay visible so the caregiver can quickly compare next-step options.
                </div>
                <div className="rounded-[22px] bg-white/85 p-4 text-sm leading-6 text-slate-700">
                  Contact: {resource.contact}
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden p-6">
          <div className="flex items-center gap-3">
            <MapPinned className="h-6 w-6 text-slate-900" />
            <div>
              <h3 className="text-2xl font-semibold text-slate-950">Map-style panel</h3>
              <p className="mt-1 text-sm text-slate-600">A stylized map surface adds geographic context without requiring a real mapping backend.</p>
            </div>
          </div>
          <div className="mt-6 rounded-[30px] bg-[radial-gradient(circle_at_top_left,_rgba(135,200,193,0.5),_transparent_28%),linear-gradient(135deg,#f8f4eb,#edf4f5)] p-6">
            <div className="rounded-[26px] border border-white/60 bg-white/45 p-10 shadow-inner">
              <div className="grid gap-6">
                {["Lotus Child Development Centre", "Bright Steps Paediatric Support", "Caregiver Learning Hub"].map((label, index) => (
                  <div key={label} className={`rounded-full px-4 py-3 text-sm font-medium shadow-sm ${index === 0 ? "bg-slate-900 text-white" : "bg-white text-slate-700"}`}>
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
