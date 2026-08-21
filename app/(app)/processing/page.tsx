"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, Pill, SectionHeading } from "@/components/ui";
import { processingSteps } from "@/lib/mock-data";

export default function ProcessingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (activeStep >= processingSteps.length - 1) {
      const done = window.setTimeout(() => router.push("/results"), 900);
      return () => window.clearTimeout(done);
    }

    const timer = window.setTimeout(() => setActiveStep((current) => current + 1), 850);
    return () => window.clearTimeout(timer);
  }, [activeStep, router]);

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Analysis processing"
        title="Animated processing states make the observation journey feel alive."
        description="This stage auto-advances through validation, feature extraction, behavioural analysis, explainable AI, and report generation before opening the results."
      />

      <Card className="overflow-hidden p-6">
        <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <div className="rounded-[28px] bg-slate-900 p-6 text-white">
            <Pill tone="teal">Live analysis</Pill>
            <h2 className="mt-4 text-3xl font-semibold">Observation session S-0821</h2>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Processing interaction video and drawing inputs using a caregiver-safe presentation layer that emphasizes observations, confidence, and explainability.
            </p>
            <div className="mt-8 h-2 rounded-full bg-white/20">
              <motion.div
                className="h-2 rounded-full bg-white"
                animate={{ width: `${((activeStep + 1) / processingSteps.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-4">
            {processingSteps.map((step, index) => {
              const isActive = index === activeStep;
              const complete = index < activeStep;

              return (
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className={`rounded-[24px] px-5 py-5 ${isActive ? "bg-teal-50" : complete ? "bg-white" : "bg-slate-50"}`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-500">Stage {index + 1}</p>
                      <p className="mt-1 text-xl font-semibold text-slate-950">{step}</p>
                    </div>
                    <Pill tone={complete ? "navy" : isActive ? "teal" : "default"}>{complete ? "Complete" : isActive ? "In progress" : "Queued"}</Pill>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
