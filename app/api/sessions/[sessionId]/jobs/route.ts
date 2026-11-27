import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listConsents } from "@/lib/server/consents/consent-store";
import { createQueuedJob } from "@/lib/server/jobs/job-store";
import { listMediaAssets } from "@/lib/server/media/media-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { findSession, updateSessionState } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  const session = await findSession((await context.params).sessionId, profiles.map((profile) => profile.id));
  if (!session) return apiError(404, "NOT_FOUND", "Observation session not found.");
  const consent = (await listConsents(session.profileId, caregiver.id)).find((record) => record.id === session.consentId && !record.withdrawnAt);
  if (!consent) return apiError(409, "INVALID_STATE", "The session no longer has active consent for processing.");
  if ((await listMediaAssets(session.id)).length === 0) return apiError(409, "INVALID_STATE", "Add authorised media before queuing processing.");
  const result = await createQueuedJob(session.id);
  if (result.created) await updateSessionState(session.id, "queued");
  return ok({ job: result.job, created: result.created }, { status: result.created ? 201 : 200 });
}
