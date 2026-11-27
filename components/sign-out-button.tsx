"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function SignOutButton(){const router=useRouter();const[busy,setBusy]=useState(false);return <button disabled={busy} onClick={async()=>{setBusy(true);await fetch('/api/auth/logout',{method:'POST'});router.push('/');router.refresh();}} className="mt-4 w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60">{busy?'Signing out…':'Sign out'}</button>}
