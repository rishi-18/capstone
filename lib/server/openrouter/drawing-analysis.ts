import type { DrawingAnalysis, DrawingSampleType } from "@/lib/domain/entities";

export class DrawingProviderError extends Error {
  constructor(public readonly code: "DRAWING_PROVIDER_NOT_CONFIGURED" | "DRAWING_PROVIDER_FAILURE" | "DRAWING_PROVIDER_INVALID_OUTPUT") { super(code); }
}

const blockedLanguage = /\b(autism|autistic|asd|diagnos(?:is|tic)?|normal|abnormal|motor control|fine motor|grip|stroke order|writing speed|psycholog(?:y|ical)|emotion(?:al)?|intent|attention|eye contact|social)\b/i;
const permittedTypes = new Set(["handwriting", "drawing", "unsure"]);

function stringList(value: unknown, name: string) {
  if (!Array.isArray(value) || value.length > 8 || !value.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 350)) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  return value.map((item) => item.trim());
}

export function parseDrawingAnalysis(content: unknown, requestedType: DrawingSampleType): DrawingAnalysis {
  if (typeof content !== "string") throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(content.trim().replace(/^```json\s*/i, "").replace(/\s*```$/, "")) as Record<string, unknown>; }
  catch { throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT"); }
  if (parsed.sampleType !== requestedType || !permittedTypes.has(String(parsed.sampleType)) || (parsed.status !== "analyzed" && parsed.status !== "insufficient_evidence")) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  if (typeof parsed.caregiverExplanation !== "string" || !parsed.caregiverExplanation.trim() || parsed.caregiverExplanation.length > 1000) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  const suggestedNextCapture = parsed.suggestedNextCapture;
  if (suggestedNextCapture !== undefined && (typeof suggestedNextCapture !== "string" || suggestedNextCapture.length > 400)) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  const suggested = typeof suggestedNextCapture === "string" ? suggestedNextCapture.trim() : "";
  const result: DrawingAnalysis = { sampleType: requestedType, status: parsed.status, visibleObservations: stringList(parsed.visibleObservations, "visibleObservations"), letterFormation: stringList(parsed.letterFormation, "letterFormation"), drawingDetails: stringList(parsed.drawingDetails, "drawingDetails"), uncertainties: stringList(parsed.uncertainties, "uncertainties"), caregiverExplanation: parsed.caregiverExplanation.trim(), ...(suggested ? { suggestedNextCapture: suggested } : {}) };
  if (blockedLanguage.test([result.caregiverExplanation, ...result.visibleObservations, ...result.letterFormation, ...result.drawingDetails, ...result.uncertainties].join(" "))) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  if (result.status === "insufficient_evidence" && result.visibleObservations.length > 0) throw new DrawingProviderError("DRAWING_PROVIDER_INVALID_OUTPUT");
  return result;
}

export async function generateDrawingAnalysis(input: { content: Buffer; contentType: "image/jpeg" | "image/png"; sampleType: DrawingSampleType; childAge?: number; taskPrompt?: string }) {
  const apiKey = process.env.DRAWING_API;
  const model = process.env.DRAWING_MODEL;
  if (!apiKey || !model) throw new DrawingProviderError("DRAWING_PROVIDER_NOT_CONFIGURED");
  const instructions = "You are writing a non-diagnostic, professional-toned caregiver observation of the actual submitted image of a child's handwriting or drawing. Return ONLY JSON with exactly this structure: {sampleType:'handwriting|drawing|unsure',status:'analyzed|insufficient_evidence',visibleObservations:string[],letterFormation:string[],drawingDetails:string[],uncertainties:string[],caregiverExplanation:string,suggestedNextCapture?:string}. Echo the supplied sampleType exactly. Observe only what the image supports. The caregiverExplanation must be one concise, natural paragraph of two to four sentences; it should summarize the most useful directly visible features in plain language and, where relevant, state a practical image limitation. Do not format that paragraph as a list. For handwriting, describe visible letter shapes, spacing, alignment, consistency, legibility, and copying accuracy only when they can be judged; do not infer writing speed, stroke order, grip, motor control, or a diagnosis. For drawings, describe visible subjects, shapes, colors, placement, repeated marks, and details; do not interpret psychology, emotion, or artistic style. Treat age and task prompt only as caregiver-provided context. If image is blank, blurred, cropped, unrelated, or too limited, set insufficient_evidence, use no visibleObservations, state what cannot be assessed, and give a practical capture suggestion. Never mention autism, normality, abnormality, diagnosis, developmental status, or risk. Keep each list concise and factual.";
  const imageUrl = `data:${input.contentType};base64,${input.content.toString("base64")}`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(45_000), headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}`, "x-title": "INTELLIGENT AUTISM SCREENING & SUPPORT PLATFORM" }, body: JSON.stringify({ model, temperature: 0.1, max_tokens: 1800, messages: [{ role: "system", content: instructions }, { role: "user", content: [{ type: "text", text: JSON.stringify({ sampleType: input.sampleType, caregiverProvidedAge: input.childAge ?? null, caregiverProvidedTaskPrompt: input.taskPrompt ?? null }) }, { type: "image_url", image_url: { url: imageUrl } }] }] }) });
      if (!response.ok) throw new DrawingProviderError("DRAWING_PROVIDER_FAILURE");
      const payload = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
      return { analysis: parseDrawingAnalysis(payload.choices?.[0]?.message?.content, input.sampleType), model };
    } catch (error) {
      if (attempt === 1 || error instanceof DrawingProviderError && error.code === "DRAWING_PROVIDER_NOT_CONFIGURED") throw error instanceof DrawingProviderError ? error : new DrawingProviderError("DRAWING_PROVIDER_FAILURE");
    }
  }
  throw new DrawingProviderError("DRAWING_PROVIDER_FAILURE");
}
