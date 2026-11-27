"use client";

import { useEffect, useState } from "react";
import { Card, Pill } from "@/components/ui";

type Explanation = {
  kind?: "standard" | "limited-observation" | "processing-failure";
  summary: string;
  limitations: string[];
  safetyNotice: string;
  model: string;
  descriptorExplanations: Array<{ descriptorId: string; explanation: string; limitation: string }>;
};

export function ReportExplanation({ sessionId }: { sessionId: string }) {
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [message, setMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    void (async () => {
      const response = await fetch(`/api/sessions/${sessionId}/explanation`);
      if (response.status === 404) return;
      const result = await response.json();
      if (response.ok) setExplanation(result.data.explanation);
    })();
  }, [sessionId]);

  async function generate() {
    setIsGenerating(true);
    setMessage("");
    const response = await fetch(`/api/sessions/${sessionId}/explanation`, { method: "POST" });
    const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Unable to generate explanation.");
    else setExplanation(result.data.explanation);
    setIsGenerating(false);
  }

  const statusLabel = explanation?.kind === "limited-observation" ? "Limited observation" : explanation?.kind === "processing-failure" ? "Processing failure" : null;

  return <Card className="p-6"><Pill tone="lavender">AI explanation</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Plain-language explanation of measured observations</h2>{explanation ? <div className="mt-5 space-y-4">{statusLabel ? <p className={explanation.kind === "processing-failure" ? "rounded-[18px] bg-rose-50 p-3 text-sm font-semibold text-rose-800" : "rounded-[18px] bg-amber-50 p-3 text-sm font-semibold text-amber-900"}>{statusLabel}</p> : null}<p className="rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700">{explanation.summary}</p>{explanation.descriptorExplanations.map((item) => <div key={item.descriptorId} className="rounded-[22px] bg-white p-4 text-sm leading-6 text-slate-700"><p>{item.explanation}</p><p className="mt-2 text-slate-500">{item.limitation}</p></div>)}<div className="rounded-[22px] bg-amber-50 p-4 text-sm leading-6 text-slate-700"><p className="font-semibold text-slate-900">Safety notice</p><p className="mt-1">{explanation.safetyNotice}</p></div><p className="text-xs text-slate-500">Model: {explanation.model}</p>{explanation.kind === "processing-failure" ? <button disabled={isGenerating} onClick={() => void generate()} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isGenerating ? "Trying again..." : "Try explanation again"}</button> : null}</div> : <><p className="mt-3 text-sm leading-6 text-slate-600">Generate a bounded explanation from the stored technical descriptors. Raw child media is not sent to OpenRouter.</p><button disabled={isGenerating} onClick={() => void generate()} className="mt-5 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{isGenerating ? "Generating..." : "Generate explanation"}</button></>}{message ? <p role="alert" className="mt-4 rounded-[22px] bg-rose-50 p-4 text-sm text-rose-800">{message}</p> : null}</Card>;
}
