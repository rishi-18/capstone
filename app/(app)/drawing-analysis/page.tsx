import { DrawingAnalysisManager } from "@/components/drawing-analysis-manager";
import { SectionHeading } from "@/components/ui";

export default function DrawingAnalysisPage() { return <div className="space-y-6"><SectionHeading eyebrow="Handwriting and drawing" title="Describe the work shown in a private image." description="Upload a handwriting or drawing sample linked to an authorized child profile. The explanation describes visible features only; it is not a diagnostic or autism-screening result." /><DrawingAnalysisManager /></div>; }
