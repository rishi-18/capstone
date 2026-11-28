"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Square } from "lucide-react";
import { Card } from "@/components/ui";

type Profile = { id: string; displayName: string };
type Result = {
  calibration?: { heldOutNormalizedRmse: number; accepted: boolean };
  captureSummary?: { usableTrials: number; validFraction: number };
  prediction?: { status: string; childScore: number | null; reason: string; disclaimer: string; caregiverExplanation?: string };
};

const targets = ["top_left", "top_center", "top_right", "middle_left", "center", "middle_right", "bottom_left", "bottom_center", "bottom_right"];
const positions: Record<string, [string, string]> = { top_left: ["8%", "8%"], top_center: ["50%", "8%"], top_right: ["92%", "8%"], middle_left: ["8%", "50%"], center: ["50%", "50%"], middle_right: ["92%", "50%"], bottom_left: ["8%", "92%"], bottom_center: ["50%", "92%"], bottom_right: ["92%", "92%"] };
const trials = Array.from({ length: 18 }, (_, index) => `Trial${String(index + 2).padStart(3, "0")}`);
const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function detectLandmarks(landmarker: any, video: HTMLVideoElement) {
  // MediaPipe logs this successful CPU delegate selection through console.error.
  // Next.js development mode promotes it to an error overlay. Filter exactly
  // that one informational line for this synchronous call; all other errors
  // continue to use the normal console and failure path.
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (args.some((item) => String(item).includes("Created TensorFlow Lite XNNPACK delegate for CPU"))) return;
    originalError(...args);
  };
  try {
    return landmarker.detectForVideo(video, performance.now()).faceLandmarks?.[0];
  } finally {
    console.error = originalError;
  }
}

export function Model1GazeSession() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [status, setStatus] = useState("Choose a profile to begin.");
  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState<string>();
  const [trial, setTrial] = useState(-1);
  const [result, setResult] = useState<Result>();
  const video = useRef<HTMLVideoElement>(null);
  const stimulus = useRef<HTMLDivElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const landmarker = useRef<any>(null);
  const session = useRef<{ id: string; started: number } | null>(null);

  useEffect(() => {
    fetch("/api/profiles").then((response) => response.json()).then((payload) => {
      setProfiles(payload.data?.profiles ?? []);
      setProfileId(payload.data?.profiles?.[0]?.id ?? "");
    });
    return () => cleanup();
  }, []);

  function cleanup(exitFullscreen = true) {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    landmarker.current?.close?.();
    landmarker.current = null;
    if (exitFullscreen && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }

  function features(): number[] | null {
    const currentVideo = video.current;
    if (!currentVideo || !landmarker.current || currentVideo.readyState < 2) return null;
    try {
      const landmarks = detectLandmarks(landmarker.current, currentVideo);
      // The Model 1 feature set needs MediaPipe's five points per iris, which
      // occupy indices 468–477. A partial result is not a valid gaze sample.
      if (!landmarks || landmarks.length < 478) return null;
      const average = (ids: number[]) => ids.reduce((sum, id) => [sum[0] + landmarks[id].x, sum[1] + landmarks[id].y], [0, 0]).map((value) => value / ids.length);
      const leftIris = average([468, 469, 470, 471, 472]);
      const rightIris = average([473, 474, 475, 476, 477]);
      const [leftOne, leftTwo, rightOne, rightTwo, nose] = [landmarks[33], landmarks[133], landmarks[362], landmarks[263], landmarks[1]];
      if (![leftOne, leftTwo, rightOne, rightTwo, nose].every(Boolean)) return null;
      const values = [(leftIris[0] - leftOne.x) / (leftTwo.x - leftOne.x), (leftIris[1] - leftOne.y) / (leftTwo.y - leftOne.y), (rightIris[0] - rightOne.x) / (rightTwo.x - rightOne.x), (rightIris[1] - rightOne.y) / (rightTwo.y - rightOne.y), nose.x, nose.y];
      return values.every(Number.isFinite) ? values : null;
    } catch {
      // MediaPipe may emit a transient worker/WASM startup error before its
      // first video frame. Treat it as an invalid sample, never as a session crash.
      return null;
    }
  }

  async function post(path: string, body: unknown = {}) {
    const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error?.message ?? "Request failed.");
    return payload.data;
  }

  async function observeCalibration(name: string) {
    const observations: number[][] = [];
    const until = Date.now() + 1800;
    while (Date.now() < until) {
      const observation = features();
      if (observation) observations.push(observation);
      await pause(100);
    }
    if (observations.length < 8) throw new Error(`Too few reliable observations for ${name.replaceAll("_", " ")}. Improve lighting and face the camera.`);
    await post(`/api/gaze-model1/sessions/${session.current!.id}/calibration`, { target: name, observations });
  }

  async function captureTrial(trialId: string, index: number) {
    setTrial(index);
    const samples: Array<{ timestampMs: number; features: number[] | null; valid: boolean }> = [];
    const end = Date.now() + 5000;
    while (Date.now() < end) {
      const observation = features();
      samples.push({ timestampMs: Date.now() - session.current!.started, features: observation, valid: !!observation });
      await pause(100);
    }
    await post(`/api/gaze-model1/sessions/${session.current!.id}/samples`, { trialId, samples });
  }

  async function start() {
    if (!profileId) return;
    setRunning(true);
    setResult(undefined);
    setStatus("Requesting camera access. Allow access when your browser asks.");
    try {
      // Do not exit the fullscreen session established during the start-button gesture.
      cleanup(false);
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (!video.current) throw new Error("Camera preview is unavailable.");
      video.current.srcObject = stream.current;
      await video.current.play();
      setStatus("Loading the face-landmark model. Please keep the face centred and well lit.");
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
      landmarker.current = await vision.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "/api/gaze-model1/face-landmarker" }, runningMode: "VIDEO", numFaces: 1 });
      // Allow the browser video pipeline and the MediaPipe worker to settle
      // before the first calibration observation.
      await pause(500);
      const data = await post("/api/gaze-model1/sessions", { profileId, screenWidth: screen.width, screenHeight: screen.height });
      session.current = { id: data.session.id, started: Date.now() };
      for (const name of targets) {
        setTarget(name);
        setStatus(`Calibration: look at the yellow target (${name.replaceAll("_", " ")}).`);
        await pause(500);
        await observeCalibration(name);
      }
      setTarget(undefined);
      setStatus("Checking calibration quality.");
      const calibration = await post(`/api/gaze-model1/sessions/${session.current.id}/calibration`, { action: "complete" });
      if (!calibration.calibration.accepted) throw new Error(`Calibration was rejected (held-out error ${calibration.calibration.heldOutNormalizedRmse.toFixed(3)}). Retry with steadier lighting and positioning.`);
      for (let index = 0; index < trials.length; index += 1) {
        setStatus(`Social-attention proxy scene ${index + 1} of 18.`);
        await captureTrial(trials[index], index);
      }
      setTrial(-1);
      setStatus("Generating the technical and plain-language session summary.");
      setResult(await post(`/api/gaze-model1/sessions/${session.current.id}/complete`));
      setStatus("Session completed.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Session stopped.");
      if (session.current?.id) void fetch(`/api/gaze-model1/sessions/${session.current.id}`, { method: "DELETE" });
    } finally {
      setTarget(undefined);
      setTrial(-1);
      setRunning(false);
      cleanup();
    }
  }

  function beginFromGesture() {
    // This invocation must remain synchronous with the click. Browsers reject
    // fullscreen requests made after camera or model-loading awaits.
    void stimulus.current?.requestFullscreen?.().catch(() => undefined);
    void start();
  }

  return <div className="space-y-6"><Card className="p-6"><div className="grid gap-5 lg:grid-cols-[300px_1fr]"><div><label className="text-sm font-semibold">Child profile<select value={profileId} onChange={(event) => setProfileId(event.target.value)} disabled={running} className="mt-2 block w-full rounded-xl border border-slate-300 p-3">{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName}</option>)}</select></label><button onClick={beginFromGesture} disabled={running || !profileId} className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{running ? <Square className="h-4 w-4" /> : <Camera className="h-4 w-4" />}{running ? "Running session" : "Start Model 1 session"}</button><video ref={video} muted playsInline className="mt-4 w-full rounded-2xl bg-slate-950" /><p className="mt-3 text-sm leading-6 text-slate-600">{status}</p></div><div ref={stimulus} className="relative min-h-[420px] overflow-hidden rounded-[24px] bg-gradient-to-b from-sky-100 to-emerald-100"><div aria-live="polite" className="absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)] rounded-xl bg-white/90 p-3 text-sm text-slate-800">{status}<br />{target ? "Look at the yellow target." : trial >= 0 ? `Scene ${trial + 1}/18: person, animal, and shared object.` : "Preparing the session."}</div>{target && <div className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 shadow-[0_0_25px_#fbbf24]" style={{ left: positions[target][0], top: positions[target][1] }} />}{trial >= 0 && <Scene index={trial} />}</div></div></Card>{result && <ResultPanel result={result} />}</div>;
}

function ResultPanel({ result }: { result: Result }) {
  const status = result.prediction?.status ?? "unavailable";
  const score = result.prediction?.childScore;
  return <Card className="p-6"><h2 className="text-xl font-semibold text-slate-950">Model 1 experimental session</h2><div className="mt-4 rounded-2xl bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100"><p>status: {status}</p><p>child_score: {typeof score === "number" ? score.toFixed(4) : "unavailable"}</p><p>usable_recordings: {result.captureSummary?.usableTrials ?? 0}/18</p><p>attempted_recordings: 18</p><p>calibration_error: {result.calibration?.heldOutNormalizedRmse?.toFixed(3) ?? "unavailable"}</p><p>calibration_quality: {result.calibration?.accepted ? "good" : "rejected"}</p><p>reason: {result.prediction?.reason ?? "No result returned."}</p></div><p className="mt-3 text-xs leading-5 text-slate-500">{result.prediction?.disclaimer}</p>{result.prediction?.caregiverExplanation && <><h3 className="mt-6 text-base font-semibold text-slate-900">Plain-language explanation</h3><p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{result.prediction.caregiverExplanation}</p></>}</Card>;
}

function Scene({ index }: { index: number }) {
  const personRight = index % 2 === 0;
  const animalRight = index % 3 !== 0;
  return <><div className="absolute top-24 h-40 w-32 rounded-[45%] border-4 border-amber-900 bg-orange-200" style={{ left: personRight ? "calc(100% - 170px)" : "40px" }}><i className="absolute left-7 top-12 h-4 w-5 rounded-full bg-white" /><i className="absolute right-7 top-12 h-4 w-5 rounded-full bg-white" /></div><div className="absolute top-56 h-20 w-28 rounded-[45%] border-4 border-amber-900 bg-amber-600" style={{ left: animalRight ? "calc(100% - 160px)" : "50px" }} /><div className="absolute top-64 h-14 w-14 rounded-full border-4 border-orange-600 bg-yellow-300" style={{ left: animalRight ? "80px" : "calc(100% - 140px)" }} /><div className="absolute top-36 text-6xl font-bold text-blue-700" style={{ left: personRight ? "calc(100% - 280px)" : "210px" }}>{personRight ? "→" : "←"}</div></>;
}
