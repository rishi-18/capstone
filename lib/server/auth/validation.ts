export type CredentialsInput = { email?: unknown; password?: unknown; displayName?: unknown };
type ValidationResult<T> = { success: true; value: T } | { success: false; error: string };

export function validateRegistration(input: CredentialsInput): ValidationResult<{ email: string; password: string; displayName: string }> {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  if (!displayName || displayName.length > 120) return { success: false, error: "Enter a name of up to 120 characters." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { success: false, error: "Enter a valid email address." };
  if (password.length < 12) return { success: false, error: "Password must contain at least 12 characters." };
  return { success: true, value: { email, password, displayName } };
}

export function validateLogin(input: CredentialsInput): ValidationResult<{ email: string; password: string }> {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!/^\S+@\S+\.\S+$/.test(email) || !password) return { success: false, error: "Enter your email address and password." };
  return { success: true, value: { email, password } };
}
