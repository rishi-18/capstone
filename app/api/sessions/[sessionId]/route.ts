import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { deleteDescriptors } from "@/lib/server/descriptors/descriptor-store";
import { deleteExplanation } from "@/lib/server/explanations/explanation-store";
import { deleteEvidenceFrames } from "@/lib/server/evidence/evidence-frame-store";
import { deleteJobs } from "@/lib/server/jobs/job-store";
import { deleteMediaAssets } from "@/lib/server/media/media-store";
import { deleteObservationEvents } from "@/lib/server/observations/observation-event-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { deleteSession, findSession } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ sessionId: string }> };
export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id); const profileIds = profiles.map((profile) => profile.id); const sessionId = (await context.params).sessionId;
  const session = await findSession(sessionId, profileIds);
  if (!session) return apiError(404, "NOT_FOUND", "Observation session not found.");
  return ok({ session });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id); const profileIds = profiles.map((profile) => profile.id); const sessionId = (await context.params).sessionId;
  if (!(await findSession(sessionId, profileIds))) return apiError(404, "NOT_FOUND", "Observation session not found.");
  await deleteExplanation(sessionId); await deleteDescriptors(sessionId); await deleteObservationEvents(sessionId); await deleteJobs(sessionId); await deleteEvidenceFrames(sessionId); await deleteMediaAssets(sessionId); await deleteSession(sessionId, profileIds);
  await recordAuditEvent("session_deleted", caregiver.id, sessionId);
  return ok({ deleted: true });
}
