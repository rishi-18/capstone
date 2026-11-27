import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { listDescriptors } from "@/lib/server/descriptors/descriptor-store";
import { findExplanation, saveExplanation } from "@/lib/server/explanations/explanation-store";
import { findLatestJobForSession } from "@/lib/server/jobs/job-store";
import { generateReportExplanation } from "@/lib/server/openrouter/report-explanation";
import { listObservationEvents } from "@/lib/server/observations/observation-event-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { findSession } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ sessionId: string }> };
async function completedOwnedSession(request: NextRequest, sessionId: string) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return { error: apiError(401, "UNAUTHENTICATED", "Sign in is required.") };
  const profiles = await listProfiles(caregiver.id);
  const session = await findSession(sessionId, profiles.map((profile) => profile.id));
  if (!session) return { error: apiError(404, "NOT_FOUND", "Observation session not found.") };
  const job = await findLatestJobForSession(session.id);
  if (!job || job.state !== "completed") return { error: apiError(409, "INVALID_STATE", "A completed processing job is required before an explanation is available.") };
  return { caregiver, session };
}

export async function GET(request: NextRequest, context: RouteContext) {
  const ownership = await completedOwnedSession(request, (await context.params).sessionId);
  if ("error" in ownership) return ownership.error;
  const explanation = await findExplanation(ownership.session.id);
  if (!explanation) return apiError(404, "NOT_FOUND", "No generated explanation exists for this report.");
  await recordAuditEvent("explanation_accessed", ownership.caregiver.id, ownership.session.id).catch(() => undefined);
  return ok({ explanation });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const ownership = await completedOwnedSession(request, (await context.params).sessionId);
  if ("error" in ownership) return ownership.error;
  try {
    const descriptors = await listDescriptors(ownership.session.id);
    if (descriptors.length === 0) return apiError(409, "INVALID_STATE", "No extracted descriptors are available to explain.");
    const existing = await findExplanation(ownership.session.id);
    const generated = await generateReportExplanation(ownership.session, descriptors, await listObservationEvents(ownership.session.id));
    const explanation = await saveExplanation({ sessionId: ownership.session.id, kind: generated.kind, model: generated.model, summary: generated.summary, descriptorExplanations: generated.descriptorExplanations, limitations: generated.limitations, safetyNotice: generated.safetyNotice });
    await recordAuditEvent(existing ? "explanation_regenerated" : "explanation_generated", ownership.caregiver.id, ownership.session.id).catch(() => undefined);
    return ok({ explanation }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to generate report explanation.";
    return apiError(500, "INTERNAL_ERROR", message);
  }
}
