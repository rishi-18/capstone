import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { claimDrawingAnalysis, completeDrawingAnalysis, drawingSampleForCaregiver, readDrawingSample, failDrawingAnalysis } from "@/lib/server/drawings/drawing-store";
import { DrawingProviderError, generateDrawingAnalysis } from "@/lib/server/openrouter/drawing-analysis";
import { listProfiles } from "@/lib/server/profiles/profile-store";
type RouteContext = { params: Promise<{ sampleId: string }> };
export async function POST(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request); if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id); const sampleId = (await context.params).sampleId; const claim = await claimDrawingAnalysis(sampleId, profiles.map((profile) => profile.id));
  if (claim.kind === "not_found") return apiError(404, "NOT_FOUND", "Drawing sample not found.");
  if (claim.kind === "busy") return apiError(409, "INVALID_STATE", "This sample is already being analyzed.");
  if (claim.kind === "retries_exhausted") return apiError(409, "INVALID_STATE", "This sample has reached the analysis retry limit.");
  if (claim.kind === "complete") return ok({ sample: drawingSampleForCaregiver(claim.sample), alreadyComplete: true });
  try {
    const content = await readDrawingSample(claim.sample); const generated = await generateDrawingAnalysis({ content, contentType: claim.sample.contentType, sampleType: claim.sample.sampleType, childAge: claim.sample.childAge, taskPrompt: claim.sample.taskPrompt }); const sample = await completeDrawingAnalysis(sampleId, generated.analysis, generated.model); if (!sample) return apiError(404, "NOT_FOUND", "Drawing sample not found."); await recordAuditEvent("drawing_analysis_generated", caregiver.id, sampleId).catch(() => undefined); return ok({ sample: drawingSampleForCaregiver(sample) });
  } catch (error) {
    const code = error instanceof DrawingProviderError ? error.code : "DRAWING_PROVIDER_FAILURE"; await failDrawingAnalysis(sampleId, code); await recordAuditEvent("drawing_analysis_failed", caregiver.id, sampleId).catch(() => undefined);
    if (code === "DRAWING_PROVIDER_NOT_CONFIGURED") return apiError(503, "INTERNAL_ERROR", "Drawing analysis is not configured on this server yet.");
    return apiError(502, "PROVIDER_FAILURE", "The vision provider could not return a usable analysis. You can try again later.");
  }
}
