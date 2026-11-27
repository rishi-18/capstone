import { ObservationReport } from "@/components/observation-report";
import { SectionHeading } from "@/components/ui";

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }) {
  const { sessionId } = await searchParams;
  return <div className="space-y-6"><SectionHeading eyebrow="Observation report" title="Inspect measured descriptors with their source media." description="Unavailable values remain unavailable. Every displayed descriptor links to authorised source media and includes its technical limitation." /><ObservationReport sessionId={sessionId} /></div>;
}
