import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { deleteDrawingSample, drawingSampleForCaregiver, findDrawingSample } from "@/lib/server/drawings/drawing-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";

type RouteContext = { params: Promise<{ sampleId: string }> };
async function ownership(request: NextRequest, context: RouteContext) { const caregiver = await authenticatedCaregiver(request); if (!caregiver) return null; const profileIds = (await listProfiles(caregiver.id)).map((profile) => profile.id); const sampleId = (await context.params).sampleId; return { caregiver, profileIds, sampleId }; }
export async function GET(request: NextRequest, context: RouteContext) { const scope = await ownership(request, context); if (!scope) return apiError(401, "UNAUTHENTICATED", "Sign in is required."); const sample = await findDrawingSample(scope.sampleId, scope.profileIds); return sample ? ok({ sample: drawingSampleForCaregiver(sample) }) : apiError(404, "NOT_FOUND", "Drawing sample not found."); }
export async function DELETE(request: NextRequest, context: RouteContext) { const scope = await ownership(request, context); if (!scope) return apiError(401, "UNAUTHENTICATED", "Sign in is required."); const sample = await findDrawingSample(scope.sampleId, scope.profileIds); if (!sample) return apiError(404, "NOT_FOUND", "Drawing sample not found."); if (sample.status === "analyzing") return apiError(409, "INVALID_STATE", "Wait for analysis to finish before removing this sample."); const deleted = await deleteDrawingSample(scope.sampleId, scope.profileIds); if (!deleted) return apiError(404, "NOT_FOUND", "Drawing sample not found."); await recordAuditEvent("drawing_sample_deleted", scope.caregiver.id, scope.sampleId).catch(() => undefined); return ok({ deleted: true }); }
