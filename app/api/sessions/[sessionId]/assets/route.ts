import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listConsents } from "@/lib/server/consents/consent-store";
import { listMediaAssets, saveMediaAsset } from "@/lib/server/media/media-store";
import { validateMediaFile } from "@/lib/server/media/validation";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { findSession, updateSessionState } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ sessionId: string }> };

async function ownedSession(request: NextRequest, sessionId: string) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return { error: apiError(401, "UNAUTHENTICATED", "Sign in is required.") };
  const profiles = await listProfiles(caregiver.id);
  const session = await findSession(sessionId, profiles.map((profile) => profile.id));
  if (!session) return { error: apiError(404, "NOT_FOUND", "Observation session not found.") };
  return { caregiver, session };
}

export async function GET(request: NextRequest, context: RouteContext) {
  const ownership = await ownedSession(request, (await context.params).sessionId);
  if ("error" in ownership) return ownership.error;
  return ok({ assets: await listMediaAssets(ownership.session.id) });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const ownership = await ownedSession(request, (await context.params).sessionId);
  if ("error" in ownership) return ownership.error;
  const activeConsent = (await listConsents(ownership.session.profileId, ownership.caregiver.id)).find((consent) => consent.id === ownership.session.consentId && !consent.withdrawnAt);
  if (!activeConsent) return apiError(409, "INVALID_STATE", "The session no longer has active consent for media upload.");
  const formData = await request.formData().catch(() => null);
  const candidate = formData?.get("file");
  const validation = await validateMediaFile(candidate instanceof File ? candidate : null);
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);
  const asset = await saveMediaAsset(ownership.session.id, validation.value, validation.contentType);
  await updateSessionState(ownership.session.id, "validated");
  return ok({ asset }, { status: 201 });
}
