"use client";

import { useState } from "react";
import { SendHorizonal } from "lucide-react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { assistantMessages, assistantPrompts } from "@/lib/mock-data";

export default function AssistantPage() {
  const [input, setInput] = useState(assistantPrompts[0]);
  const [messages, setMessages] = useState([
    {
      role: "user",
      content: "What does Attention Stability mean in simple terms?"
    },
    ...assistantMessages
  ]);

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="AI knowledge assistant"
        title="A polished RAG-style chat surface with bilingual framing and citations."
        description="Answers are mock responses grounded in educational language, source cards, and a visible disclaimer that the assistant does not replace professional guidance."
      />

      <div className="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
        <Card className="p-6">
          <Pill tone="navy">Suggested questions</Pill>
          <div className="mt-6 space-y-3">
            {assistantPrompts.map((prompt) => (
              <button
                key={prompt}
                className="w-full rounded-[22px] bg-white/85 px-4 py-4 text-left text-sm leading-6 text-slate-700"
                onClick={() => setInput(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-[24px] bg-teal-50 p-5">
            <p className="text-sm font-semibold text-slate-900">Language selector</p>
            <div className="mt-3 flex gap-3">
              <button className="rounded-full bg-slate-900 px-4 py-2 text-sm text-white">English</button>
              <button className="rounded-full bg-white px-4 py-2 text-sm text-slate-700">Hindi</button>
            </div>
          </div>
        </Card>

        <Card className="flex min-h-[620px] flex-col p-6">
          <div className="flex-1 space-y-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[85%] rounded-[24px] px-5 py-4 text-sm leading-6 ${message.role === "user" ? "ml-auto bg-slate-900 text-white" : "bg-white/85 text-slate-700"}`}
              >
                {message.content}
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_0.78fr]">
            <div className="rounded-[24px] bg-amber-50 p-5 text-sm leading-6 text-slate-700">
              Educational disclaimer: responses are informational and should be discussed with qualified professionals for clinical assessment or treatment planning.
            </div>
            <div className="rounded-[24px] bg-white/85 p-5">
              <p className="text-sm font-semibold text-slate-900">Mock sources</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Autism Caregiver Education Guide, 2026 • Paediatric Observation Handbook • Family Support Resource Notes</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-[24px] bg-white px-4 py-3">
            <input value={input} onChange={(event) => setInput(event.target.value)} className="flex-1 border-none bg-transparent outline-none" />
            <button
              className="rounded-full bg-slate-900 p-3 text-white"
              onClick={() =>
                setMessages((current) => [
                  ...current,
                  { role: "user", content: input },
                  {
                    role: "assistant",
                    content:
                      "Observed trends are best understood as patterns over time that can support conversations with professionals. They should not be read as a diagnosis."
                  }
                ])
              }
            >
              <SendHorizonal className="h-4 w-4" />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
