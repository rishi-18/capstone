import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { findCaregiverById, publicCaregiver } from "@/lib/server/auth/caregiver-store";
import { readSession } from "@/lib/server/auth/session";

export async function GET(request: NextRequest) {
  const session = readSession(request);
  if (!session) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");

  const caregiver = await findCaregiverById(session.caregiverId);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Account no longer exists.");
  return ok({ caregiver: publicCaregiver(caregiver) });
}
