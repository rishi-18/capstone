type GazeExplanationInput = {
  calibrationError: number;
  calibrationAccepted: boolean;
  usableTrials: number;
  totalTrials: number;
  validFraction: number;
  predictionStatus: string;
  experimentalScore: number | null;
  providerReason: string;
};

function fallback(input: GazeExplanationInput) {
  const calibration = input.calibrationAccepted
    ? "The camera calibration met this session's technical quality check."
    : "The camera calibration did not meet this session's technical quality check.";
  const coverage = `${input.usableTrials} of ${input.totalTrials} scenes had enough valid gaze estimates, with ${Math.round(input.validFraction * 100)}% valid samples overall.`;
  const result = input.predictionStatus === "ok" && input.experimentalScore !== null
    ? "An experimental model output was produced. It is a research similarity value only and cannot determine whether a child is autistic."
    : "No experimental model value was produced for this session.";
  return `${calibration} ${coverage} ${result}`;
}

function isSafe(text: string) {
  return text.length >= 30 && text.length <= 1200 && !/autism probability|diagnos(?:is|tic)|severity|screening decision|risk score/i.test(text);
}

export async function explainGazeSession(input: GazeExplanationInput) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return fallback(input);
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}`, "x-title": "INTELLIGENT AUTISM SCREENING & SUPPORT PLATFORM" },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/free",
        temperature: 0.1,
        max_tokens: 220,
        messages: [
          { role: "system", content: "Write one short, caregiver-facing paragraph in plain language using only the supplied technical webcam-session summary. Explain whether calibration and sample coverage were sufficient and whether an experimental model output was available. Do not infer behaviours, traits, attention, emotion, eye contact, autism, diagnosis, likelihood, severity, treatment, or a clinical conclusion. If a score exists, call it an experimental research similarity value and state that it cannot determine whether a child is autistic. Never mention camera frames, API keys, or implementation details." },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
    });
    const payload = await response.json().catch(() => null) as { choices?: Array<{ message?: { content?: unknown } }> } | null;
    const text = payload?.choices?.[0]?.message?.content;
    return typeof text === "string" && isSafe(text.trim()) ? text.trim() : fallback(input);
  } catch {
    return fallback(input);
  }
}
