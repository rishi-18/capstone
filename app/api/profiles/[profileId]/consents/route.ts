import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { createConsent, listConsents } from "@/lib/server/consents/consent-store";
import { findProfile } from "@/lib/server/profiles/profile-store";

type RouteContext = { params: Promise<{ profileId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profileId = (await context.params).profileId;
  if (!(await findProfile(profileId, caregiver.id))) return apiError(404, "NOT_FOUND", "Child profile not found.");
  return ok({ consents: await listConsents(profileId, caregiver.id) });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const body = await request.json().catch(() => ({}));
  if (body.accepted !== true) return apiError(422, "INVALID_INPUT", "You must confirm consent before continuing.");
  const profileId = (await context.params).profileId;
  if (!(await findProfile(profileId, caregiver.id))) return apiError(404, "NOT_FOUND", "Child profile not found.");
  return ok({ consent: await createConsent(profileId, caregiver.id) }, { status: 201 });
}
