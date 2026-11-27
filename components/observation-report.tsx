"use client";

import { useEffect, useState } from "react";
import { Card, Pill } from "@/components/ui";
import { ReportExplanation } from "@/components/report-explanation";
import { DeleteSessionButton } from "@/components/delete-session-button";

type Report = {
  session: { id: string; activityContext: string; captureDate: string; caregiverNotes?: string };
  job: { id: string; state: string; completedAt?: string };
  descriptors: Array<{ id: string; assetId: string; evidenceFrameId?: string; name: string; value: string | number | null; units?: string; availability: string; qualityStatus: string; limitation: string; algorithmVersion: string }>;
  observationEvents: Array<{ id: string; assetId: string; evidenceFrameId?: string; type: string; startTimestampMs: number; endTimestampMs: number; description: string; reliability: "sufficient" | "limited"; limitation: string; algorithmVersion: string }>;
  evidenceFrames: Array<{ id: string; timestampMs?: number; preprocessing: string; qualityStatus: string }>;
  assets: Array<{ id: string; originalFileName: string; contentType: string }>;
};

export function ObservationReport({ sessionId }: { sessionId?: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [message, setMessage] = useState("Loading report...");

  useEffect(() => {
    if (!sessionId) {
      setMessage("Open Results from a completed observation session to view its report.");
      return;
    }
    void (async () => {
      const response = await fetch(`/api/sessions/${sessionId}/report`);
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error?.message ?? "Unable to load report.");
        return;
      }
      setReport(result.data);
      setMessage("");
    })();
  }, [sessionId]);

  if (!report) return <Card className="p-6"><p className="text-sm leading-6 text-slate-700">{message}</p></Card>;

  const assetName = (assetId: string) => report.assets.find((asset) => asset.id === assetId)?.originalFileName ?? "Source media";
  const evidenceFrame = (frameId?: string) => report.evidenceFrames.find((frame) => frame.id === frameId);

  return <div className="space-y-6">
    <Card className="p-6"><Pill tone="navy">Completed observation report</Pill><h2 className="mt-4 text-3xl font-semibold text-slate-950">{report.session.activityContext}</h2><p className="mt-2 text-sm text-slate-600">Capture date: {report.session.captureDate} | Job completed: {report.job.completedAt ? new Date(report.job.completedAt).toLocaleString() : "recorded"}</p>{report.session.caregiverNotes ? <div className="mt-5 rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700"><p className="font-semibold text-slate-900">Caregiver-reported context</p><p className="mt-2">{report.session.caregiverNotes}</p></div> : null}<div className="mt-5 rounded-[22px] bg-amber-50 p-4 text-sm leading-6 text-slate-700">These are automated technical observations, not an autism diagnosis, risk score, treatment recommendation, or assessment of social engagement.</div></Card>

    <Card className="p-6"><Pill tone="teal">Visible observations</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Evidence-linked observations</h2>{report.observationEvents.length === 0 ? <p className="mt-4 rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700">No supported visible observations were recorded for this session. This does not describe the child&apos;s behavior; it means no approved observation event has been produced.</p> : <div className="mt-5 space-y-3">{report.observationEvents.map((event) => { const frame = evidenceFrame(event.evidenceFrameId); return <article key={event.id} className="rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700"><p className="font-semibold text-slate-900">{event.description}</p><p className="mt-1">{(event.startTimestampMs / 1000).toFixed(2)}s to {(event.endTimestampMs / 1000).toFixed(2)}s | {event.reliability} reliability</p><p className="mt-2 text-slate-600">{event.limitation}</p>{frame ? <a className="mt-3 inline-block font-semibold text-slate-900 underline" href={`/api/evidence/frames/${frame.id}`} target="_blank" rel="noreferrer">View derived evidence frame</a> : <a className="mt-3 inline-block font-semibold text-slate-900 underline" href={`/api/evidence/assets/${event.assetId}`} target="_blank" rel="noreferrer">View {assetName(event.assetId)}</a>}</article>; })}</div>}</Card>

    <Card className="p-6"><Pill tone="teal">Measurements and source evidence</Pill><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="border-b border-slate-200 text-slate-500"><tr><th className="pb-3 pr-4 font-medium">Descriptor</th><th className="pb-3 pr-4 font-medium">Value</th><th className="pb-3 pr-4 font-medium">Quality</th><th className="pb-3 pr-4 font-medium">Limitation</th><th className="pb-3 font-medium">Evidence</th></tr></thead><tbody>{report.descriptors.map((descriptor) => { const frame = evidenceFrame(descriptor.evidenceFrameId); return <tr className="border-b border-slate-100 align-top" key={descriptor.id}><td className="py-4 pr-4 font-semibold text-slate-900">{descriptor.name.replaceAll("_", " ")}</td><td className="py-4 pr-4 text-slate-700">{descriptor.availability === "unavailable" ? "Unavailable" : `${descriptor.value ?? "Unavailable"}${descriptor.units ? ` ${descriptor.units}` : ""}`}</td><td className="py-4 pr-4 text-slate-700">{descriptor.qualityStatus}</td><td className="py-4 pr-4 leading-6 text-slate-600">{descriptor.limitation}</td><td className="py-4">{frame ? <><a className="font-semibold text-slate-900 underline" href={`/api/evidence/frames/${frame.id}`} target="_blank" rel="noreferrer">View derived evidence frame</a><p className="mt-1 text-xs text-slate-500">{frame.timestampMs !== undefined ? `${(frame.timestampMs / 1000).toFixed(2)}s | ` : ""}{frame.preprocessing} | {frame.qualityStatus}</p></> : <a className="font-semibold text-slate-900 underline" href={`/api/evidence/assets/${descriptor.assetId}`} target="_blank" rel="noreferrer">View {assetName(descriptor.assetId)}</a>}<p className="mt-1 text-xs text-slate-500">{descriptor.algorithmVersion}</p></td></tr>; })}</tbody></table></div><DeleteSessionButton sessionId={report.session.id}/></Card>
    <ReportExplanation sessionId={report.session.id} />
  </div>;
}
