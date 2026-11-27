import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { findLatestJobForSession } from "@/lib/server/jobs/job-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { listSessions } from "@/lib/server/sessions/session-store";
export async function GET(request: NextRequest) { const caregiver = await authenticatedCaregiver(request); if (!caregiver) return apiError(401,"UNAUTHENTICATED","Sign in is required."); const profiles=await listProfiles(caregiver.id); const sessions=await listSessions(profiles.map(p=>p.id)); const items=await Promise.all(sessions.slice(0,8).map(async session=>({session,job:await findLatestJobForSession(session.id)}))); return ok({caregiver,profiles,items}); }
