import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listConsents } from "@/lib/server/consents/consent-store";
import { createDrawingSample, drawingSampleForCaregiver, listDrawingSamples } from "@/lib/server/drawings/drawing-store";
import { validateDrawingDetails, validateDrawingImage } from "@/lib/server/drawings/drawing-validation";
import { findProfile, listProfiles } from "@/lib/server/profiles/profile-store";

export async function GET(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request); if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profileId = request.nextUrl.searchParams.get("profileId");
  if (profileId && !await findProfile(profileId, caregiver.id)) return apiError(404, "NOT_FOUND", "Child profile not found.");
  const profiles = profileId ? [profileId] : (await listProfiles(caregiver.id)).map((profile) => profile.id);
  return ok({ samples: (await listDrawingSamples(profiles)).map(drawingSampleForCaregiver) });
}

export async function POST(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request); if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const form = await request.formData().catch(() => null); if (!form) return apiError(422, "INVALID_INPUT", "Use a multipart form upload.");
  const profileId = form.get("profileId"); if (typeof profileId !== "string" || !await findProfile(profileId, caregiver.id)) return apiError(404, "NOT_FOUND", "Child profile not found.");
  const consent = (await listConsents(profileId, caregiver.id)).find((entry) => !entry.withdrawnAt); if (!consent) return apiError(409, "INVALID_STATE", "Active caregiver consent is required before uploading a sample.");
  const details = validateDrawingDetails({ sampleType: form.get("sampleType"), childAge: form.get("childAge"), taskPrompt: form.get("taskPrompt") }); if (!details.success) return apiError(422, "INVALID_INPUT", details.error);
  const file = form.get("file"); const image = await validateDrawingImage(file instanceof File ? file : null); if (!image.success) return apiError(image.error.includes("10 MB") ? 413 : 422, "INVALID_INPUT", image.error);
  const sample = await createDrawingSample({ profileId, ...details.value, originalFileName: file instanceof File ? file.name : "drawing", ...image.value });
  await recordAuditEvent("drawing_sample_uploaded", caregiver.id, sample.id).catch(() => undefined);
  return ok({ sample: drawingSampleForCaregiver(sample) }, { status: 201 });
}
