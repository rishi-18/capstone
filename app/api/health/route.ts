import { ok } from "@/lib/server/api-response";
import { serviceStatus } from "@/lib/server/service-status";

/**
 * Infrastructure-only endpoint. It does not expose profile, media, or model data.
 */
export async function GET() {
  return ok({
    service: serviceStatus.service,
    status: serviceStatus.status,
    version: serviceStatus.version,
    timestamp: serviceStatus.timestamp()
  });
}
