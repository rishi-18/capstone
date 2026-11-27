import { ok } from "@/lib/server/api-response";
import { sessionCookie } from "@/lib/server/auth/session";

export async function POST() {
  const response = ok({ signedOut: true });
  response.cookies.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  return response;
}
