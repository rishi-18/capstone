"use client";

import { useEffect, useState } from "react";
import type { ChildProfile, ConsentRecord } from "@/lib/domain/entities";
import { Card, Pill } from "@/components/ui";

export function ConsentManager() {
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadProfiles() {
    const response = await fetch("/api/profiles"); const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to load child profiles."); setIsLoading(false); return; }
    setProfiles(result.data.profiles); setSelectedProfileId(result.data.profiles[0]?.id ?? ""); setIsLoading(false);
  }
  async function loadConsents(profileId: string) {
    if (!profileId) { setConsents([]); return; }
    const response = await fetch(`/api/profiles/${profileId}/consents`); const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to load consent history."); return; }
    setConsents(result.data.consents); setMessage("");
  }
  useEffect(() => { void loadProfiles(); }, []);
  useEffect(() => { void loadConsents(selectedProfileId); }, [selectedProfileId]);
  async function recordConsent() {
    const response = await fetch(`/api/profiles/${selectedProfileId}/consents`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accepted }) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to record consent."); return; }
    setAccepted(false); await loadConsents(selectedProfileId);
  }
  async function withdraw(consentId: string) {
    const response = await fetch(`/api/profiles/${selectedProfileId}/consents/${consentId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ withdraw: true }) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to withdraw consent."); return; }
    await loadConsents(selectedProfileId);
  }
  if (isLoading) return <Card className="p-6"><p className="text-sm text-slate-600">Loading child profiles…</p></Card>;
  return <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
    <Card className="p-6"><Pill tone="navy">Version 1.0</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Record caregiver consent</h2><p className="mt-3 text-sm leading-6 text-slate-600">Consent authorises this platform to create a non-diagnostic observation record from authorised child media. It does not authorise diagnosis, treatment, or clinical decision-making. Consent can be withdrawn at any time.</p>
      {profiles.length === 0 ? <p className="mt-6 rounded-[22px] bg-amber-50 p-4 text-sm text-slate-700">Create a child profile before recording consent.</p> : <><label className="mt-6 block text-sm font-medium text-slate-700">Child profile<select value={selectedProfileId} onChange={(event) => setSelectedProfileId(event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal">{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName}</option>)}</select></label><label className="mt-6 flex items-start gap-3 rounded-[22px] bg-slate-50 p-4 text-sm leading-6 text-slate-700"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 h-4 w-4 accent-slate-900" />I confirm that I am authorised to provide consent for this child and understand the purpose and non-diagnostic limits described above.</label><button onClick={() => void recordConsent()} className="mt-5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Record consent</button></>}
      {message ? <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">{message}</p> : null}
    </Card>
    <Card className="p-6"><Pill tone="teal">Consent history</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Profile consent records</h2><div className="mt-6 space-y-3">{consents.length === 0 ? <p className="rounded-[22px] bg-slate-50 p-4 text-sm text-slate-600">No consent has been recorded for this profile.</p> : consents.map((consent) => <div key={consent.id} className="rounded-[22px] bg-slate-50 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-slate-900">Consent version {consent.consentVersion}</p><p className="mt-1 text-sm text-slate-600">Accepted {new Date(consent.acceptedAt).toLocaleString()}</p><p className="mt-1 text-sm text-slate-600">{consent.withdrawnAt ? `Withdrawn ${new Date(consent.withdrawnAt).toLocaleString()}` : "Active"}</p></div>{!consent.withdrawnAt ? <button onClick={() => void withdraw(consent.id)} className="rounded-xl bg-rose-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800">Withdraw</button> : null}</div></div>)}</div></Card>
  </div>;
}
