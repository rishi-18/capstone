import { apiError, ok } from "@/lib/server/api-response";
import { findCaregiverByEmail, publicCaregiver } from "@/lib/server/auth/caregiver-store";
import { verifyPassword } from "@/lib/server/auth/password";
import { createSessionToken, sessionCookie } from "@/lib/server/auth/session";
import { validateLogin } from "@/lib/server/auth/validation";

export async function POST(request: Request) {
  const validation = validateLogin(await request.json().catch(() => ({})));
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);

  const caregiver = await findCaregiverByEmail(validation.value.email);
  if (!caregiver || !(await verifyPassword(validation.value.password, caregiver.passwordHash))) {
    return apiError(401, "UNAUTHENTICATED", "Email address or password is incorrect.");
  }

  const response = ok({ caregiver: publicCaregiver(caregiver) });
  response.cookies.set(sessionCookie.name, createSessionToken(caregiver.id, caregiver.email), sessionCookie.options);
  return response;
}
