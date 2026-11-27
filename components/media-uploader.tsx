"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileImage, FileVideo, UploadCloud } from "lucide-react";
import { Card, Pill } from "@/components/ui";

export function MediaUploader({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isQueuing, setIsQueuing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [assets, setAssets] = useState<Array<{ id: string; originalFileName: string; contentType: string; byteSize: number }>>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function loadAssets() {
    const response = await fetch(`/api/sessions/${sessionId}/assets`); const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to load uploaded media."); return; }
    setAssets(result.data.assets);
  }
  useEffect(() => { void loadAssets(); return () => streamRef.current?.getTracks().forEach((track) => track.stop()); }, [sessionId]);
  function chooseFile(event: ChangeEvent<HTMLInputElement>) { setFile(event.target.files?.[0] ?? null); setMessage(""); }
  async function startRecording() {
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setMessage("This browser does not support camera recording. Select a video file instead."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream; chunksRef.current = [];
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8") ? "video/webm;codecs=vp8" : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = () => { const recording = new File([new Blob(chunksRef.current, { type: mimeType })], `recording-${new Date().toISOString()}.webm`, { type: mimeType }); setFile(recording); stream.getTracks().forEach((track) => track.stop()); if (videoRef.current) videoRef.current.srcObject = null; setIsRecording(false); };
      recorder.start(); recorderRef.current = recorder; setIsRecording(true);
    } catch { setMessage("Camera permission was not granted or the camera is unavailable."); }
  }
  function stopRecording() { recorderRef.current?.stop(); }
  async function upload() {
    if (!file) { setMessage("Record or select a file before uploading."); return; }
    setIsUploading(true); setMessage("");
    const formData = new FormData(); formData.set("file", file);
    const response = await fetch(`/api/sessions/${sessionId}/assets`, { method: "POST", body: formData }); const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Unable to upload media.");
    else {
      setFile(null);
      setMessage("Media accepted. Queuing processing…");
      const queued = await fetch(`/api/sessions/${sessionId}/jobs`, { method: "POST" });
      const queueResult = await queued.json();
      if (!queued.ok) { setMessage(queueResult.error?.message ?? "Media was uploaded, but processing could not be queued."); await loadAssets(); }
      else router.push(`/processing?jobId=${queueResult.data.job.id}`);
    }
    setIsUploading(false);
  }
  async function queueProcessing() {
    setIsQueuing(true); setMessage("");
    const response = await fetch(`/api/sessions/${sessionId}/jobs`, { method: "POST" }); const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Unable to queue processing.");
    else router.push(`/processing?jobId=${result.data.job.id}`);
    setIsQueuing(false);
  }
  return <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
    <Card className="p-6"><Pill tone="navy">Session media</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Record or select authorised media</h2><p className="mt-2 text-sm leading-6 text-slate-600">Supported formats: MP4, WebM, MOV, JPEG, and PNG. Video recording uses the device camera without audio.</p>
      <video ref={videoRef} muted playsInline className={`mt-6 aspect-video w-full rounded-[24px] bg-slate-900 ${isRecording ? "block" : "hidden"}`} />
      <div className="mt-6 flex flex-wrap gap-3"><button onClick={() => void startRecording()} disabled={isRecording} className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"><Camera className="h-4 w-4" />Record video</button>{isRecording ? <button onClick={stopRecording} className="rounded-2xl bg-rose-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800">Stop recording</button> : null}<label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-200"><UploadCloud className="h-4 w-4" />Select file<input type="file" accept="video/mp4,video/webm,video/quicktime,.mov,image/jpeg,image/png" onChange={chooseFile} className="hidden" /></label></div>
      {file ? <div className="mt-5 rounded-[22px] bg-slate-50 p-4 text-sm text-slate-700"><p className="font-semibold text-slate-900">Ready: {file.name}</p><p className="mt-1">{file.type} • {(file.size / 1024 / 1024).toFixed(2)} MB</p><button disabled={isUploading} onClick={() => void upload()} className="mt-4 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isUploading ? "Uploading…" : "Upload to this session"}</button></div> : null}
      {message ? <p className="mt-5 rounded-[22px] bg-teal-50 p-4 text-sm leading-6 text-slate-700">{message}</p> : null}
    </Card>
    <Card className="p-6"><Pill tone="teal">Accepted media</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Private session assets</h2><div className="mt-6 space-y-3">{assets.length === 0 ? <p className="rounded-[22px] bg-slate-50 p-4 text-sm text-slate-600">No media has been accepted for this session.</p> : assets.map((asset) => <div key={asset.id} className="flex items-center gap-3 rounded-[22px] bg-slate-50 p-4">{asset.contentType.startsWith("video/") ? <FileVideo className="h-5 w-5 text-slate-700" /> : <FileImage className="h-5 w-5 text-slate-700" />}<div><p className="text-sm font-semibold text-slate-900">{asset.originalFileName}</p><p className="mt-1 text-xs text-slate-600">{asset.contentType} • {(asset.byteSize / 1024 / 1024).toFixed(2)} MB</p></div></div>)}</div>{assets.length > 0 ? <button disabled={isQueuing} onClick={() => void queueProcessing()} className="mt-6 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isQueuing ? "Queuing…" : "Queue processing"}</button> : null}</Card>
  </div>;
}
