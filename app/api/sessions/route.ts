import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listConsents } from "@/lib/server/consents/consent-store";
import { findProfile, listProfiles } from "@/lib/server/profiles/profile-store";
import { createSession, listSessions } from "@/lib/server/sessions/session-store";
import { validateSession } from "@/lib/server/sessions/validation";

export async function GET(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  return ok({ sessions: await listSessions(profiles.map((profile) => profile.id)) });
}

export async function POST(request: NextRequest) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const validation = validateSession(await request.json().catch(() => ({})));
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);
  const input = validation.value;
  if (!(await findProfile(input.profileId, caregiver.id))) return apiError(404, "NOT_FOUND", "Child profile not found.");
  const activeConsent = (await listConsents(input.profileId, caregiver.id)).find((consent) => consent.id === input.consentId && !consent.withdrawnAt);
  if (!activeConsent) return apiError(409, "INVALID_STATE", "An active consent record is required for this session.");
  return ok({ session: await createSession(input) }, { status: 201 });
}
