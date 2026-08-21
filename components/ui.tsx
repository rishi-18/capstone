import { ReactNode } from "react";

export function Pill({
  children,
  tone = "default"
}: {
  children: ReactNode;
  tone?: "default" | "navy" | "teal" | "lavender";
}) {
  const tones = {
    default: "bg-white/80 text-slate-600",
    navy: "bg-slate-900 text-white",
    teal: "bg-teal-100 text-teal-900",
    lavender: "bg-indigo-100 text-indigo-900"
  };

  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Card({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`surface border-soft shadow-premium rounded-[28px] ${className}`}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? <p className="mb-2 text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{eyebrow}</p> : null}
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600 md:text-base">{description}</p>
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
