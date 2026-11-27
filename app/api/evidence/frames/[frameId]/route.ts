import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { findEvidenceFrame, readEvidenceFrame } from "@/lib/server/evidence/evidence-frame-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { listSessions } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ frameId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  const sessions = await listSessions(profiles.map((profile) => profile.id));
  const frame = await findEvidenceFrame((await context.params).frameId, sessions.map((session) => session.id));
  if (!frame) return apiError(404, "NOT_FOUND", "Evidence frame not found.");
  return new NextResponse(await readEvidenceFrame(frame), { headers: { "content-type": frame.contentType, "cache-control": "private, no-store" } });
}
