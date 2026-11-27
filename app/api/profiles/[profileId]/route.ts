import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { recordAuditEvent } from "@/lib/server/audit/audit-store";
import { deleteProfileData } from "@/lib/server/profiles/delete-profile-data";
import { deleteProfile, findProfile, updateProfile } from "@/lib/server/profiles/profile-store";
import { validateProfile } from "@/lib/server/profiles/validation";

type RouteContext = { params: Promise<{ profileId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profile = await findProfile((await context.params).profileId, caregiver.id);
  if (!profile) return apiError(404, "NOT_FOUND", "Child profile not found.");
  return ok({ profile });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const validation = validateProfile(await request.json().catch(() => ({})));
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);
  const profile = await updateProfile((await context.params).profileId, caregiver.id, validation.value);
  if (!profile) return apiError(404, "NOT_FOUND", "Child profile not found.");
  return ok({ profile });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profileId = (await context.params).profileId;
  if (!(await findProfile(profileId, caregiver.id))) return apiError(404, "NOT_FOUND", "Child profile not found.");
  const { deletedSessionCount } = await deleteProfileData(profileId, caregiver.id);
  const deleted = await deleteProfile(profileId, caregiver.id);
  if (!deleted) return apiError(404, "NOT_FOUND", "Child profile not found.");
  await recordAuditEvent("profile_deleted", caregiver.id, profileId);
  return ok({ deleted: true, deletedSessionCount });
}
