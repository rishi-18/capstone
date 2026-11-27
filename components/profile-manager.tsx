"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import type { ChildProfile } from "@/lib/domain/entities";
import { Card, Pill } from "@/components/ui";

type ProfileForm = { displayName: string; dateOfBirth: string; languageContext: string };
const emptyForm: ProfileForm = { displayName: "", dateOfBirth: "", languageContext: "" };

export function ProfileManager() {
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadProfiles() {
    setIsLoading(true);
    const response = await fetch("/api/profiles");
    const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to load child profiles."); setProfiles([]); }
    else { setProfiles(result.data.profiles); setMessage(""); }
    setIsLoading(false);
  }
  useEffect(() => { void loadProfiles(); }, []);
  function updateField(field: keyof ProfileForm, value: string) { setForm((current) => ({ ...current, [field]: value })); }
  function beginEdit(profile: ChildProfile) { setEditingId(profile.id); setForm({ displayName: profile.displayName, dateOfBirth: profile.dateOfBirth ?? "", languageContext: profile.languageContext ?? "" }); setMessage(""); }
  function cancelEdit() { setEditingId(null); setForm(emptyForm); }
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setIsSaving(true); setMessage("");
    const response = await fetch(editingId ? `/api/profiles/${editingId}` : "/api/profiles", { method: editingId ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const result = await response.json();
    if (!response.ok) setMessage(result.error?.message ?? "Unable to save the child profile.");
    else { cancelEdit(); await loadProfiles(); }
    setIsSaving(false);
  }
  async function removeProfile(profile: ChildProfile) {
    if (!window.confirm(`Delete ${profile.displayName}'s profile and all linked consent records, sessions, media, measurements, jobs, and explanations? This cannot be undone.`)) return;
    setDeletingId(profile.id); setMessage("");
    const response = await fetch(`/api/profiles/${profile.id}`, { method: "DELETE" }); const result = await response.json();
    if (!response.ok) { setMessage(result.error?.message ?? "Unable to delete the child profile."); setDeletingId(null); return; }
    if (editingId === profile.id) cancelEdit(); await loadProfiles(); setDeletingId(null);
  }
  if (isLoading) return <Card className="p-6"><p className="text-sm text-slate-600">Loading your child profiles…</p></Card>;
  if (message === "Sign in is required.") return <Card className="p-6"><p className="text-sm text-slate-700">Sign in to manage child profiles.</p><Link className="mt-4 inline-flex rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white" href="/">Go to sign in</Link></Card>;
  return <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
    <Card className="p-6"><Pill tone="navy">{editingId ? "Edit child profile" : "Add child profile"}</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">{editingId ? "Update profile details" : "Create a child profile"}</h2><p className="mt-2 text-sm leading-6 text-slate-600">Only profile details needed to organise consented observation sessions are collected here.</p><form className="mt-6 space-y-4" onSubmit={saveProfile}>
      <label className="block text-sm font-medium text-slate-700">Child name<input required value={form.displayName} onChange={(event) => updateField("displayName", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
      <label className="block text-sm font-medium text-slate-700">Date of birth <span className="font-normal text-slate-500">(optional)</span><input type="date" value={form.dateOfBirth} onChange={(event) => updateField("dateOfBirth", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
      <label className="block text-sm font-medium text-slate-700">Language context <span className="font-normal text-slate-500">(optional)</span><input value={form.languageContext} onChange={(event) => updateField("languageContext", event.target.value)} placeholder="For example, English / Hindi" className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-normal" /></label>
      {message ? <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{message}</p> : null}<div className="flex gap-3"><button disabled={isSaving} className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{isSaving ? "Saving…" : editingId ? "Save changes" : "Create profile"}</button>{editingId ? <button type="button" onClick={cancelEdit} className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-200">Cancel</button> : null}</div>
    </form></Card>
    <Card className="p-6"><Pill tone="teal">Your child profiles</Pill><h2 className="mt-4 text-2xl font-semibold text-slate-950">Profiles you can manage</h2><div className="mt-6 space-y-3">{profiles.length === 0 ? <p className="rounded-[22px] bg-slate-50 p-5 text-sm text-slate-600">No child profile has been added yet.</p> : profiles.map((profile) => <div key={profile.id} className="rounded-[24px] bg-slate-50 p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-lg font-semibold text-slate-950">{profile.displayName}</p><p className="mt-1 text-sm text-slate-600">{profile.dateOfBirth ? `Date of birth: ${profile.dateOfBirth}` : "Date of birth not recorded"}</p><p className="mt-1 text-sm text-slate-600">{profile.languageContext || "Language context not recorded"}</p></div><div className="flex gap-2"><button disabled={deletingId === profile.id} onClick={() => beginEdit(profile)} className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60">Edit</button><button disabled={deletingId === profile.id} onClick={() => void removeProfile(profile)} className="rounded-xl bg-rose-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 disabled:opacity-60">{deletingId === profile.id ? "Deleting…" : "Delete"}</button></div></div></div>)}</div></Card>
  </div>;
}
