import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { listDescriptors } from "@/lib/server/descriptors/descriptor-store";
import { listEvidenceFrames } from "@/lib/server/evidence/evidence-frame-store";
import { findLatestJobForSession } from "@/lib/server/jobs/job-store";
import { listMediaAssets } from "@/lib/server/media/media-store";
import { listObservationEvents } from "@/lib/server/observations/observation-event-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { findSession } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  const session = await findSession((await context.params).sessionId, profiles.map((profile) => profile.id));
  if (!session) return apiError(404, "NOT_FOUND", "Observation session not found.");
  const job = await findLatestJobForSession(session.id);
  if (!job || job.state !== "completed") return apiError(409, "INVALID_STATE", "A completed processing job is required before a report is available.");
  await recordAuditEvent("report_accessed", caregiver.id, session.id).catch(() => undefined);
  return ok({ session, job, descriptors: await listDescriptors(session.id), observationEvents: await listObservationEvents(session.id), evidenceFrames: await listEvidenceFrames(session.id), assets: await listMediaAssets(session.id) });
}
