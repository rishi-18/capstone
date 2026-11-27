import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { EvidenceFrame } from "@/lib/domain/entities";

interface EvidenceDatabase { frames: EvidenceFrame[] }
const dataDirectory = path.join(process.cwd(), "data");
const evidenceDirectory = path.join(dataDirectory, "private-evidence");
const databasePath = path.join(dataDirectory, "evidence-frames.json");

async function loadDatabase(): Promise<EvidenceDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as EvidenceDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { frames: [] }; throw error; }
}
async function saveDatabase(database: EvidenceDatabase) {
  await mkdir(dataDirectory, { recursive: true }); const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8"); await rename(temporaryPath, databasePath);
}
export async function listEvidenceFrames(sessionId: string) { const database = await loadDatabase(); return database.frames.filter((frame) => frame.sessionId === sessionId); }
export async function findEvidenceFrame(frameId: string, sessionIds: string[]) { const database = await loadDatabase(); return database.frames.find((frame) => frame.id === frameId && sessionIds.includes(frame.sessionId)) ?? null; }
export async function readEvidenceFrame(frame: EvidenceFrame) { return readFile(path.join(evidenceDirectory, frame.privateStorageKey)); }
export async function deleteEvidenceFrames(sessionId: string) {
  const database = await loadDatabase(); const frames = database.frames.filter((frame) => frame.sessionId === sessionId);
  for (const frame of frames) await unlink(path.join(evidenceDirectory, frame.privateStorageKey)).catch(() => undefined);
  database.frames = database.frames.filter((frame) => frame.sessionId !== sessionId); await saveDatabase(database); return frames.length;
}
