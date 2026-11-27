import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { findJob } from "@/lib/server/jobs/job-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { listSessions } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ jobId: string }> };
export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  const sessions = await listSessions(profiles.map((profile) => profile.id));
  const job = await findJob((await context.params).jobId, sessions.map((session) => session.id));
  if (!job) return apiError(404, "NOT_FOUND", "Processing job not found.");
  return ok({ job });
}
