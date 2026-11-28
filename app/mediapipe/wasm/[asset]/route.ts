import { readFile } from "node:fs/promises";
import path from "node:path";
import { apiError } from "@/lib/server/api-response";
const allowed = new Set(["vision_wasm_internal.js", "vision_wasm_internal.wasm", "vision_wasm_nosimd_internal.js", "vision_wasm_nosimd_internal.wasm"]);
export async function GET(_request: Request, context: { params: Promise<{ asset: string }> }) { const asset = (await context.params).asset; if (!allowed.has(asset)) return apiError(404, "NOT_FOUND", "MediaPipe asset not found."); const content = await readFile(path.join(process.cwd(), "node_modules", "@mediapipe", "tasks-vision", "wasm", asset)).catch(() => null); if (!content) return apiError(404, "NOT_FOUND", "MediaPipe asset not found."); return new Response(content, { headers: { "content-type": asset.endsWith(".wasm") ? "application/wasm" : "application/javascript", "cache-control": "public, max-age=31536000, immutable" } }); }
