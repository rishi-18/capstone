import { AppShell } from "@/components/app-shell";
import { findCaregiverById } from "@/lib/server/auth/caregiver-store";
import { readSessionToken } from "@/lib/server/auth/session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const session = readSessionToken(cookieStore.get("iasp_session")?.value);
  const caregiver = session ? await findCaregiverById(session.caregiverId) : null;

  if (!caregiver) redirect("/");

  return <AppShell>{children}</AppShell>;
}
