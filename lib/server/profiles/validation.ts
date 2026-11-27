export type ProfileInput = { displayName?: unknown; dateOfBirth?: unknown; languageContext?: unknown };
type ValidationResult<T> = { success: true; value: T } | { success: false; error: string };

function optionalText(value: unknown, maximumLength: number) {
  if (value === undefined || value === null || value === "") return undefined;
  return typeof value === "string" && value.trim().length <= maximumLength ? value.trim() : null;
}

export function validateProfile(input: ProfileInput): ValidationResult<{ displayName: string; dateOfBirth?: string; languageContext?: string }> {
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const dateOfBirth = optionalText(input.dateOfBirth, 10);
  const languageContext = optionalText(input.languageContext, 120);
  if (!displayName || displayName.length > 120) return { success: false, error: "Enter a child name of up to 120 characters." };
  if (dateOfBirth === null || (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth))) return { success: false, error: "Use YYYY-MM-DD for date of birth." };
  if (dateOfBirth && new Date(`${dateOfBirth}T00:00:00.000Z`) > new Date()) return { success: false, error: "Date of birth cannot be in the future." };
  if (languageContext === null) return { success: false, error: "Language context must be 120 characters or fewer." };
  return { success: true, value: { displayName, dateOfBirth, languageContext } };
}
