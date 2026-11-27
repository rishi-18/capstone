import { redirect } from "next/navigation";

export default async function EvidencePage({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }) {
  const { sessionId } = await searchParams;
  redirect(sessionId ? `/results?sessionId=${encodeURIComponent(sessionId)}` : "/progress");
}
