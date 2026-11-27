import { ProcessingStatus } from "@/components/processing-status";
import { SectionHeading } from "@/components/ui";
export default async function ProcessingPage({ searchParams }: { searchParams: Promise<{ jobId?: string }> }) { const { jobId } = await searchParams; return <div className="space-y-6"><SectionHeading eyebrow="Processing status" title="Track the real media-processing job." description="Job states are queued, running, completed, or failed. Failed jobs are never substituted with measurements." /><ProcessingStatus jobId={jobId} /></div>; }
