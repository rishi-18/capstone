import { LiveDashboard } from "@/components/live-dashboard";
import { SectionHeading } from "@/components/ui";
export default function DashboardPage(){return <div className="space-y-6"><SectionHeading eyebrow="IASP dashboard" title="Your IASP caregiver workspace." description="Profile and session information is shown only for the signed-in caregiver. Measurements remain in their evidence-linked reports."/><LiveDashboard/></div>}
