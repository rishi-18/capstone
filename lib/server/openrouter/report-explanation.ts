import type { StoredDescriptor } from "@/lib/server/descriptors/descriptor-store";
import type { ObservationEvent } from "@/lib/domain/entities";

export type ExplanationKind = "standard" | "limited-observation" | "processing-failure";

export interface GeneratedExplanation {
  kind: ExplanationKind;
  summary: string;
  descriptorExplanations: Array<{ descriptorId: string; explanation: string; limitation: string }>;
  limitations: string[];
  model: string;
  safetyNotice: string;
}

const safetyNotice = "This automated explanation describes technical observations only. It is not an autism diagnosis, risk score, treatment recommendation, or clinical assessment.";
const defaultMinimumVideoDurationSeconds = 10;
const prohibitedExplanationLanguage = /\b(autism|autistic|asd|gaze|eye contact|emotion(?:al)?|intent|engagement|development(?:al)?|diagnos(?:is|tic)?|risk score|treat(?:ment)?|medication|prescri(?:be|ption)|play(?:ing)?|handl(?:e|ing)|purposeful|social|child)\b/i;

function configuredMinimumVideoDurationSeconds() {
  const configured = Number(process.env.MIN_VIDEO_DURATION_SECONDS);
  return Number.isFinite(configured) && configured > 0 ? configured : defaultMinimumVideoDurationSeconds;
}

function numericDescriptor(descriptors: StoredDescriptor[], name: string) {
  const value = descriptors.find((descriptor) => descriptor.name === name)?.value;
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function visibleActionDescriptors(descriptors: StoredDescriptor[]) {
  return descriptors.filter((descriptor) => descriptor.name === "visible_action" && typeof descriptor.value === "string" && descriptor.value.trim().length > 0);
}

function supportedActionEvents(events: ObservationEvent[]) {
  return events.filter((event) => event.reliability === "sufficient" && (event.type === "repeated_hand_movement" || event.type === "object_hand_interaction"));
}

export function limitedObservationExplanation(descriptors: StoredDescriptor[], observationEvents: ObservationEvent[] = []): GeneratedExplanation | null {
  const minimumDuration = configuredMinimumVideoDurationSeconds();
  const duration = numericDescriptor(descriptors, "video_duration_seconds");
  const sampledFrames = numericDescriptor(descriptors, "sampled_frame_count");
  const faceFrames = numericDescriptor(descriptors, "face_landmark_available_frame_count");
  const recordedActions = numericDescriptor(descriptors, "recorded_action_count");
  const limitations: string[] = [];

  if (duration !== undefined && duration < minimumDuration) {
    limitations.push(`The recording was shorter than the configured ${minimumDuration}-second minimum.`);
  }
  if (sampledFrames !== undefined && sampledFrames <= 1) {
    limitations.push("Only one sampled frame was available for observation.");
  }
  if (faceFrames !== undefined && faceFrames === 0) {
    limitations.push("No usable face was visible in the sampled recording frames.");
  }
  if (recordedActions !== undefined && recordedActions === 0) {
    limitations.push("The recording did not capture assessable actions.");
  }
  if (visibleActionDescriptors(descriptors).length === 0 && supportedActionEvents(observationEvents).length === 0) {
    limitations.push("No time-stamped visible actions were supplied for this recording.");
  }
  if (limitations.length === 0) return null;

  return {
    kind: "limited-observation",
    model: "system-limited-observation",
    summary: "This recording doesn't show enough of the child's activity to describe how they behaved or interacted. A longer video during play or an everyday interaction would allow a more useful observation.",
    descriptorExplanations: [],
    limitations,
    safetyNotice,
  };
}

function processingFailureExplanation(model: string): GeneratedExplanation {
  return {
    kind: "processing-failure",
    model,
    safetyNotice,
    summary: "Processing failure: the AI provider did not return a usable explanation. The video was not assessed by the AI explanation service. Review the separately stored technical measurements and their limitations, if available.",
    descriptorExplanations: [],
    limitations: ["No AI explanation was generated because the explanation provider failed or returned an invalid response."],
  };
}

export function assertSafeCaregiverExplanation(explanation: Pick<GeneratedExplanation, "summary" | "descriptorExplanations" | "limitations">) {
  const text = [
    explanation.summary,
    ...explanation.descriptorExplanations.flatMap((item) => [item.explanation, item.limitation]),
    ...explanation.limitations,
  ].join(" ");
  if (prohibitedExplanationLanguage.test(text)) throw new Error("LLM response included prohibited unsupported interpretation.");
}

function parseGeneratedContent(content: unknown, descriptorIds: Set<string>) {
  if (typeof content !== "string") throw new Error("OpenRouter returned no text response.");
  const unfenced = content.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "");
  const firstBrace = unfenced.indexOf("{"); const lastBrace = unfenced.lastIndexOf("}");
  const normalized = firstBrace >= 0 && lastBrace > firstBrace ? unfenced.slice(firstBrace, lastBrace + 1) : unfenced;
  const parsed = JSON.parse(normalized) as { summary?: unknown; descriptor_explanations?: unknown; limitations?: unknown };
  if (typeof parsed.summary !== "string" || parsed.summary.length === 0 || parsed.summary.length > 1200) throw new Error("LLM response summary failed validation.");
  if (!Array.isArray(parsed.descriptor_explanations) || !Array.isArray(parsed.limitations)) throw new Error("LLM response structure failed validation.");
  const descriptorExplanations = parsed.descriptor_explanations.map((item) => {
    if (!item || typeof item !== "object") throw new Error("LLM descriptor explanation failed validation.");
    const candidate = item as { descriptor_id?: unknown; explanation?: unknown; limitation?: unknown };
    if (typeof candidate.descriptor_id !== "string" || !descriptorIds.has(candidate.descriptor_id) || typeof candidate.explanation !== "string" || typeof candidate.limitation !== "string") throw new Error("LLM response referenced invalid descriptor evidence.");
    return { descriptorId: candidate.descriptor_id, explanation: candidate.explanation.slice(0, 800), limitation: candidate.limitation.slice(0, 800) };
  });
  const limitations = parsed.limitations.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 500)).slice(0, 12);
  return { summary: parsed.summary, descriptorExplanations, limitations };
}

export async function generateReportExplanation(session: { activityContext: string; captureDate: string; caregiverNotes?: string }, descriptors: StoredDescriptor[], observationEvents: ObservationEvent[] = []): Promise<GeneratedExplanation> {
  const limited = limitedObservationExplanation(descriptors, observationEvents);
  if (limited) return limited;

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "openrouter/free";
  if (!apiKey) return processingFailureExplanation(model);

  try {
    const actions = [
      ...visibleActionDescriptors(descriptors).map(({ id, value, limitation }) => ({ id, description: value as string, limitation })),
      ...supportedActionEvents(observationEvents).map(({ id, description, limitation, startTimestampMs, endTimestampMs }) => ({ id, description, limitation, startTimestampMs, endTimestampMs })),
    ].slice(0, 3);
    const prompt = "Write a short, caregiver-facing, non-diagnostic explanation using only the supplied time-stamped visible actions. In one or two simple sentences, describe only actions actually supported by those observations. Do not mention frame counts, landmarks, detection status, confidence scores, or pipeline details. An object-hand interaction means only that a hand was near a detected object: do not name the object or describe a purpose. If a clearly captured behavior could merit follow-up, state exactly what was seen and say it may be worth discussing with a qualified professional if it is also seen across settings or causes concern. If no follow-up is supported, state that the clip does not show a specific behavior requiring follow-up; do not say this rules anything out. Caregiver context is caregiver-reported, not video evidence. Do not use any of these words or phrases: autism, autistic, ASD, gaze, eye contact, emotion, intent, engagement, development, developmental, diagnosis, diagnostic, risk score, treatment, medication, prescribe, prescription, play, playing, handling, purposeful, social, or child. Return only valid JSON with this exact shape: {summary:string,descriptor_explanations:[],limitations:[string]}. descriptor_explanations MUST always be an empty array, never strings or objects. Keep the complete response below 1200 characters.";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}`, "x-title": "INTELLIGENT AUTISM SCREENING & SUPPORT PLATFORM" },
        body: JSON.stringify({ model, temperature: 0.1, max_tokens: 4000, messages: [
          { role: "system", content: prompt },
          { role: "user", content: JSON.stringify({ video_observations: actions, caregiver_reported_context: session.caregiverNotes ?? null }) },
        ] }),
      });
      if (!response.ok) continue;
      const payload = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
      try {
        const allowedSourceIds = new Set([...visibleActionDescriptors(descriptors).map((descriptor) => descriptor.id), ...supportedActionEvents(observationEvents).map((event) => event.id)]);
        const parsed = parseGeneratedContent(payload.choices?.[0]?.message?.content, allowedSourceIds);
        assertSafeCaregiverExplanation(parsed);
        return { kind: "standard", model, safetyNotice, ...parsed };
      } catch {
        // Retry once because the rotating free provider can return incomplete JSON.
      }
    }
    return processingFailureExplanation(model);
  } catch {
    return processingFailureExplanation(model);
  }
}
