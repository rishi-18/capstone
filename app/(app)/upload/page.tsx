"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { FileImage, FileVideo, Trash2, UploadCloud } from "lucide-react";
import { useState } from "react";
import { Card, Pill, SectionHeading } from "@/components/ui";

const uploadFields = [
  { id: "video", label: "Interaction videos", icon: FileVideo, placeholder: "guided-play-session.mp4" },
  { id: "drawing", label: "Drawings / handwriting", icon: FileImage, placeholder: "story-card-drawing.jpg" }
];

export default function UploadPage() {
  const [files, setFiles] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState("Child was calm after a short warm-up and responded best to visual prompts.");

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Upload & analyze"
        title="Prepare premium observation uploads with notes, previews, and progress states."
        description="Both drag-and-drop zones are mock-powered but fully interactive so the caregiver journey feels real from the first action."
        action={
          <Link href="/processing" className="dark-surface rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
            Begin analysis
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          {uploadFields.map((field, index) => {
            const Icon = field.icon;
            const active = files[field.id];

            return (
              <Card key={field.id} className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Pill tone={index === 0 ? "teal" : "lavender"}>{field.label}</Pill>
                    <h2 className="mt-4 text-2xl font-semibold text-slate-950">Drop files or use demo preview</h2>
                  </div>
                  <Icon className="h-8 w-8 text-slate-900" />
                </div>

                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="mt-6 flex w-full flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/80 px-6 py-10 text-center"
                  onClick={() => setFiles((current) => ({ ...current, [field.id]: true }))}
                >
                  <UploadCloud className="h-10 w-10 text-slate-700" />
                  <p className="mt-4 text-lg font-semibold text-slate-900">Tap to add a demo file</p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">High-quality drag-and-drop zone with validation, preview, and remove interaction.</p>
                </motion.button>

                <AnimatePresence initial={false}>
                  {active ? (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="mt-5 rounded-[24px] bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{field.placeholder}</p>
                          <p className="mt-1 text-sm text-slate-500">Preview ready • Upload progress 100%</p>
                        </div>
                        <button
                          className="rounded-full bg-white p-3 shadow-sm"
                          onClick={() => setFiles((current) => ({ ...current, [field.id]: false }))}
                        >
                          <Trash2 className="h-4 w-4 text-slate-700" />
                        </button>
                      </div>
                      <div className="mt-4 h-2 rounded-full bg-slate-200">
                        <div className="h-2 rounded-full bg-slate-900" style={{ width: "100%" }} />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>

        <Card className="p-6">
          <Pill>Observation notes</Pill>
          <h2 className="mt-4 text-2xl font-semibold text-slate-950">Caregiver context</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">These notes travel into the mock analysis report so the downstream pages feel connected to the upload step.</p>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="mt-6 min-h-48 w-full rounded-[24px] border border-slate-200 bg-white px-4 py-4 text-sm leading-6 outline-none"
          />
          <div className="mt-6 grid gap-3">
            {[
              "Validate supported formats before analysis begins.",
              "Keep caregiver-visible language simple and non-diagnostic.",
              "Transition automatically into the processing workflow."
            ].map((item) => (
              <div key={item} className="rounded-[20px] bg-amber-50 px-4 py-4 text-sm leading-6 text-slate-700">
                {item}
              </div>
            ))}
          </div>
          <Link href="/processing" className="dark-surface mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white">
            Begin analysis
          </Link>
        </Card>
      </div>
    </div>
  );
}
