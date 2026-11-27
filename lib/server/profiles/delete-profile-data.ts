import { deleteConsents } from "@/lib/server/consents/consent-store";
import { deleteDescriptors } from "@/lib/server/descriptors/descriptor-store";
import { deleteEvidenceFrames } from "@/lib/server/evidence/evidence-frame-store";
import { deleteExplanation } from "@/lib/server/explanations/explanation-store";
import { deleteJobs } from "@/lib/server/jobs/job-store";
import { deleteMediaAssets } from "@/lib/server/media/media-store";
import { deleteObservationEvents } from "@/lib/server/observations/observation-event-store";
import { deleteDrawingSamples } from "@/lib/server/drawings/drawing-store";
import { deleteSession, listSessions } from "@/lib/server/sessions/session-store";

export async function deleteProfileData(profileId: string, caregiverId: string) {
  const sessions = await listSessions([profileId]);
  for (const session of sessions) {
    await deleteExplanation(session.id);
    await deleteDescriptors(session.id);
    await deleteObservationEvents(session.id);
    await deleteJobs(session.id);
    await deleteEvidenceFrames(session.id);
    await deleteMediaAssets(session.id);
    await deleteSession(session.id, [profileId]);
  }
  await deleteDrawingSamples(profileId);
  await deleteConsents(profileId, caregiverId);
  return { deletedSessionCount: sessions.length };
}
