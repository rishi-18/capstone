import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/server/api-response";
import { authenticatedCaregiver } from "@/lib/server/auth/require-caregiver";
import { listMediaAssets, readMediaAsset } from "@/lib/server/media/media-store";
import { listProfiles } from "@/lib/server/profiles/profile-store";
import { listSessions } from "@/lib/server/sessions/session-store";

type RouteContext = { params: Promise<{ assetId: string }> };
export async function GET(request: NextRequest, context: RouteContext) {
  const caregiver = await authenticatedCaregiver(request);
  if (!caregiver) return apiError(401, "UNAUTHENTICATED", "Sign in is required.");
  const profiles = await listProfiles(caregiver.id);
  const sessions = await listSessions(profiles.map((profile) => profile.id));
  const assetId = (await context.params).assetId;
  for (const session of sessions) {
    const asset = (await listMediaAssets(session.id)).find((candidate) => candidate.id === assetId);
    if (asset) return new NextResponse(await readMediaAsset(asset), { headers: { "content-type": asset.contentType, "cache-control": "private, no-store" } });
  }
  return apiError(404, "NOT_FOUND", "Evidence asset not found.");
}
