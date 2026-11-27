import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { createProfile, listProfiles } from "@/lib/server/profiles/profile-store";
import { validateProfile } from "@/lib/server/profiles/validation";

export async function GET(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  return ok({ profiles: await listProfiles(caregiver.id) });
}

export async function POST(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const validation = validateProfile(await request.json().catch(() => ({})));
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);
  const profile = await createProfile({ caregiverId: caregiver.id, ...validation.value });
  return ok({ profile }, { status: 201 });
}
