export type SessionInput = { profileId?: unknown; consentId?: unknown; activityContext?: unknown; captureDate?: unknown; caregiverNotes?: unknown };
type ValidationResult<T> = { success: true; value: T } | { success: false; error: string };

export function validateSession(input: SessionInput): ValidationResult<{ profileId: string; consentId: string; activityContext: string; captureDate: string; caregiverNotes?: string }> {
  const profileId = typeof input.profileId === "string" ? input.profileId : "";
  const consentId = typeof input.consentId === "string" ? input.consentId : "";
  const activityContext = typeof input.activityContext === "string" ? input.activityContext.trim() : "";
  const captureDate = typeof input.captureDate === "string" ? input.captureDate : "";
  const caregiverNotes = typeof input.caregiverNotes === "string" ? input.caregiverNotes.trim() : "";
  if (!profileId || !consentId) return { success: false, error: "Select a child profile with active consent." };
  if (!activityContext || activityContext.length > 200) return { success: false, error: "Enter an activity context of up to 200 characters." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(captureDate)) return { success: false, error: "Use YYYY-MM-DD for the capture date." };
  if (new Date(`${captureDate}T00:00:00.000Z`) > new Date()) return { success: false, error: "Capture date cannot be in the future." };
  if (caregiverNotes.length > 2000) return { success: false, error: "Caregiver notes must be 2,000 characters or fewer." };
  return { success: true, value: { profileId, consentId, activityContext, captureDate, caregiverNotes: caregiverNotes || undefined } };
}
