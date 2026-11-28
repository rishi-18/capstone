import { readFile } from "node:fs/promises";
import path from "node:path";
export async function GET() { const file = await readFile(path.join(process.cwd(), "worker", "models", "face_landmarker.task")); return new Response(file, { headers: { "content-type": "application/octet-stream", "cache-control": "public, max-age=86400" } }); }
