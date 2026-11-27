import { SessionTimeline } from "@/components/session-timeline";
import { SectionHeading } from "@/components/ui";

export default function ProgressPage() {
  return <div className="space-y-6"><SectionHeading eyebrow="Observation history" title="Review completed sessions in chronological context." description="The platform preserves each session's original measurements and limitations. It does not label changes as clinical progress or improvement." /><SessionTimeline /></div>;
}
