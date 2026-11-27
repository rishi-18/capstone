import type { NextRequest } from "next/server";
import { findCaregiverById, publicCaregiver } from "@/lib/server/auth/caregiver-store";
import { readSession } from "@/lib/server/auth/session";

export async function authenticatedCaregiver(request: NextRequest) {
  const session = readSession(request);
  if (!session) return null;

  const caregiver = await findCaregiverById(session.caregiverId);
  return caregiver ? publicCaregiver(caregiver) : null;
}
