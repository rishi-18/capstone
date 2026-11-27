"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ChildProfile, ConsentRecord } from "@/lib/domain/entities";
import { Card, Pill } from "@/components/ui";

export function SessionManager() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [consentId, setConsentId] = useState("");
  const [activityContext, setActivityContext] = useState("");
  const [captureDate, setCaptureDate] = useState(new Date().toISOString().slice(0, 10));
  const [caregiverNotes, setCaregiverNotes] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { void (async () => { const response = await fetch("/api/profiles"); const result = await response.json(); if (!response.ok) { setMessage(result.error?.message ?? "Unable to load profiles."); } else { setProfiles(result.data.profiles); setProfileId(result.data.profiles[0]?.id ?? ""); } setIsLoading(false); })(); }, []);
  useEffect(() => { void (async () => { if (!profileId) { setConsents([]); return; } const response = await fetch(`/api/profiles/${profileId}/consents`); const result = await response.json(); if (!response.ok) { setMessage(result.error?.message ?? "Unable to load consent."); return; } const active = result.data.consents.filter((consent: ConsentRecord) => !consent.withdrawnAt); setConsents(active); setConsentId(active[0]?.id ?? ""); })(); }, [profileId]);
  async function createSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const response = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ profileId, consentId, activityContext, captureDate, caregiverNotes }) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to create observation session."); return; }
    router.push(`/upload?sessionId=${result.data.session.id}`);
  }
  if (isLoading) return <Card className="p-6"><p className="text-sm text-slate-600">Loading profiles and consent…</p></Card>;
  return <Card className="p-6"><Pill tone="navy">Step 1 of 2</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Create an observation session</h2><p className="mt-2 text-sm leading-6 text-slate-600">Start with an owned child profile and active consent. This records the context that will accompany later media.</p>{profiles.length === 0 ? <p className="mt-6 rounded-[22px] bg-amber-50 p-4 text-sm text-slate-700">Create a child profile and record consent before starting a session.</p> : <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={createSession}>
    <label className="text-sm font-medium text-slate-700">Child profile<select value={profileId} onChange={(event) => setProfileId(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal">{profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.displayName}</option>)}</select></label>
    <label className="text-sm font-medium text-slate-700">Active consent<select required value={consentId} onChange={(event) => setConsentId(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal"><option value="">Select active consent</option>{consents.map((consent) => <option value={consent.id} key={consent.id}>Version {consent.consentVersion} - {new Date(consent.acceptedAt).toLocaleDateString()}</option>)}</select></label>
    <label className="text-sm font-medium text-slate-700">Activity context<input required value={activityContext} onChange={(event) => setActivityContext(event.target.value)} placeholder="For example, guided play" className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
    <label className="text-sm font-medium text-slate-700">Capture date<input required type="date" value={captureDate} onChange={(event) => setCaptureDate(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
    <label className="text-sm font-medium text-slate-700 md:col-span-2">Caregiver context <span className="font-normal text-slate-500">(optional)</span><textarea value={caregiverNotes} onChange={(event) => setCaregiverNotes(event.target.value)} className="mt-2 min-h-28 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
    <div className="md:col-span-2"><button className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Create session</button></div>
  </form>}{message ? <p className="mt-5 rounded-2xl bg-teal-50 p-4 text-sm leading-6 text-slate-700">{message}</p> : null}</Card>;
}
