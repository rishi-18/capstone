import { apiError, ok } from "@/lib/server/api-response";
import { createCaregiver, findCaregiverByEmail, publicCaregiver } from "@/lib/server/auth/caregiver-store";
import { hashPassword } from "@/lib/server/auth/password";
import { createSessionToken, sessionCookie } from "@/lib/server/auth/session";
import { validateRegistration } from "@/lib/server/auth/validation";

export async function POST(request: Request) {
  const validation = validateRegistration(await request.json().catch(() => ({})));
  if (!validation.success) return apiError(422, "INVALID_INPUT", validation.error);

  if (await findCaregiverByEmail(validation.value.email)) {
    return apiError(409, "INVALID_STATE", "An account already exists for that email address.");
  }

  const caregiver = await createCaregiver({
    ...validation.value,
    passwordHash: await hashPassword(validation.value.password)
  });
  const response = ok({ caregiver: publicCaregiver(caregiver) });
  response.cookies.set(sessionCookie.name, createSessionToken(caregiver.id, caregiver.email), sessionCookie.options);
  return response;
}
