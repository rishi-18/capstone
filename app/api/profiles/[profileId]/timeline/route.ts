import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listDescriptors } from "@/lib/server/descriptors/descriptor-store";
import { findLatestJobForSession } from "@/lib/server/jobs/job-store";
import { findProfile } from "@/lib/server/profiles/profile-store";
import { listSessions } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ profileId: string }> };
export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profileId = (await context.params).profileId;
  if (!(await findProfile(profileId, caregiver.id))) return apiError(404, "NOT_FOUND", "Child profile not found.");
  const sessions = (await listSessions([profileId])).filter((session) => session.profileId === profileId);
  const items = [];
  for (const session of sessions) {
    const job = await findLatestJobForSession(session.id);
    if (job?.state !== "completed") continue;
    items.push({ session, descriptors: await listDescriptors(session.id) });
  }
  return ok({ timeline: items });
}
