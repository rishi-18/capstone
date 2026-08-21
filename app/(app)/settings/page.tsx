import { Card, Pill, SectionHeading } from "@/components/ui";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Settings & privacy"
        title="Transparent controls for account, child profiles, data, notifications, and security."
        description="The settings area reinforces trust with concise privacy messaging and caregiver-friendly controls rather than backend implementation detail."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        {[
          {
            title: "Account",
            items: ["Caregiver profile", "Preferred language", "Communication preferences"]
          },
          {
            title: "Child profiles",
            items: ["Manage profiles", "Observation routines", "Consent preferences"]
          },
          {
            title: "Privacy & data",
            items: ["Media retention controls", "Download observation summary", "Delete uploaded session"]
          },
          {
            title: "Notifications",
            items: ["Weekly observation reminder", "Report-ready updates", "Resource recommendations"]
          },
          {
            title: "Security",
            items: ["Trusted devices", "Password reset", "Two-step verification"]
          },
          {
            title: "About",
            items: ["Platform overview", "Responsible AI statement", "Version 0.1 prototype"]
          }
        ].map((group, index) => (
          <Card key={group.title} className="p-6">
            <Pill tone={index % 3 === 0 ? "navy" : index % 3 === 1 ? "teal" : "lavender"}>{group.title}</Pill>
            <div className="mt-5 space-y-3">
              {group.items.map((item) => (
                <label key={item} className="flex items-center justify-between rounded-[22px] bg-white/85 px-4 py-4 text-sm text-slate-700">
                  {item}
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-slate-900" />
                </label>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
