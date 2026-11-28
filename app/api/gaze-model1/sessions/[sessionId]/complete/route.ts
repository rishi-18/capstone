import type { NextRequest } from "next/server";
import { apiError, ok } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { densityMap, minUsableTrials, minValidFraction, trialIds } from "@/lib/server/gaze-model1/protocol";
import { findGazeSession, gazePublic, updateGazeSession, writeGazeArtifacts } from "@/lib/server/gaze-model1/store";
import { explainGazeSession } from "@/lib/server/openrouter/gaze-explanation";

type Context = { params: Promise<{ sessionId: string }> };
const disclaimer = "Experimental similarity score only; never an autism probability, diagnosis, screening decision, or severity measure.";

export async function POST(request: NextRequest, context: Context) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const id = (await context.params).sessionId;
  const session = await findGazeSession(id, caregiver.id);
  if (!session) return apiError(404, "NOT_FOUND", "Gaze session not found.");
  if (!session.calibration?.accepted) return apiError(409, "INVALID_STATE", "Accepted calibration is required before completion.");

  const maps = trialIds.map((trialId) => ({ trialId, ...densityMap(session.samples.filter((sample) => sample.recordingId === trialId)) }));
  const valid = session.samples.filter((sample) => sample.valid).length;
  const validFraction = session.samples.length ? valid / session.samples.length : 0;
  const usable = maps.filter((map) => map.usable).length;
  let prediction: Record<string, unknown> = {
    status: "unavailable", childScore: null, reason: "No compatible experimental model checkpoint is configured, so no score was generated.", checkpointId: null, disclaimer,
  };

  if (usable < minUsableTrials || validFraction < minValidFraction) {
    prediction.reason = `Capture quality is insufficient: ${usable}/18 usable trials and ${Math.round(validFraction * 100)}% valid samples. At least ${minUsableTrials}/18 usable trials and ${Math.round(minValidFraction * 100)}% valid samples are required.`;
  } else {
    // Local development defaults to the documented service address. Production
    // should set GAZE_INFERENCE_URL explicitly.
    const inferenceUrl = process.env.GAZE_INFERENCE_URL || "http://127.0.0.1:8010";
    try {
      const response = await fetch(`${inferenceUrl.replace(/\/$/, "")}/v1/infer`, {
        method: "POST", signal: AbortSignal.timeout(45_000), headers: { "content-type": "application/json" },
        body: JSON.stringify({ participantId: session.participantId, samples: session.samples }),
      });
      const remote = await response.json().catch(() => null);
      if (response.ok && remote && (remote.status === "ok" || remote.status === "unavailable")) prediction = { ...remote, disclaimer };
      else if (remote && typeof remote.detail === "string") prediction.reason = remote.detail;
      else prediction.reason = "The experimental inference service did not return a usable result.";
    } catch {
      prediction.reason = "The local experimental inference service is not running. Start the Model 1 service, then retry the session.";
    }
  }

  const captureSummary = { totalSamples: session.samples.length, validSamples: valid, validFraction, usableTrials: usable, trialCount: 18, qualityGates: { minValidSamplesPerTrial: 20, minUsableTrials, minValidFraction } };
  prediction.caregiverExplanation = await explainGazeSession({
    calibrationError: session.calibration.heldOutNormalizedRmse,
    calibrationAccepted: session.calibration.accepted,
    usableTrials: usable,
    totalTrials: 18,
    validFraction,
    predictionStatus: String(prediction.status),
    experimentalScore: typeof prediction.childScore === "number" ? prediction.childScore : null,
    providerReason: String(prediction.reason ?? ""),
  });
  const updated = await updateGazeSession(id, caregiver.id, (item) => { item.status = "completed"; });
  if (!updated) return apiError(404, "NOT_FOUND", "Gaze session not found.");
  await writeGazeArtifacts(updated, { captureSummary, gazeMaps: { maps }, prediction });
  return ok({ session: gazePublic(updated), calibration: updated.calibration, captureSummary, gazeMaps: maps, prediction });
}
