import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { withdrawConsent } from "@/lib/server/consents/consent-store";

type RouteContext = { params: Promise<{ profileId: string; consentId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const body = await request.json().catch(() => ({}));
  if (body.withdraw !== true) return apiError(422, "INVALID_INPUT", "Only consent withdrawal is supported here.");
  const { profileId, consentId } = await context.params;
  const consent = await withdrawConsent(profileId, consentId, caregiver.id);
  if (!consent) return apiError(404, "NOT_FOUND", "Consent record not found.");
  return ok({ consent });
}
