import { MediaUploader } from "@/components/media-uploader";
import { SessionManager } from "@/components/session-manager";
import { SectionHeading } from "@/components/ui";

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }) {
  const { sessionId } = await searchParams;
  return <div className="space-y-6"><SectionHeading eyebrow={sessionId ? "Record & upload" : "New observation"} title={sessionId ? "Add authorised media to this observation session." : "Record session context before adding authorised media."} description={sessionId ? "Accepted media remains private and is not processed until the separate processing function is implemented." : "Create an owned, consented session first."} />{sessionId ? <MediaUploader sessionId={sessionId} /> : <SessionManager />}</div>;
}
