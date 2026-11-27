import type { NextRequest } from "next/server";
import { apiError } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { findDrawingSample, readDrawingSample } from "@/lib/server/drawings/drawing-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
type RouteContext = { params: Promise<{ sampleId: string }> };
export async function GET(request: NextRequest, context: RouteContext) { const caregiver = await authenticatedCaregiver(request); if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required."); const profiles = await listProfiles(caregiver.id); const sample = await findDrawingSample((await context.params).sampleId, profiles.map((profile) => profile.id)); if (!sample) return apiError(404, "NOT_FOUND", "Drawing sample not found."); const content = await readDrawingSample(sample).catch(() => null); if (!content) return apiError(404, "NOT_FOUND", "Drawing image not found."); return new Response(content, { headers: { "content-type": sample.contentType, "cache-control": "private, no-store", "x-content-type-options": "nosniff" } }); }
