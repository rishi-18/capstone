import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DrawingAnalysis, DrawingSample, DrawingSampleType } from "@/lib/domain/entities";

export type CaregiverDrawingSample = Omit<DrawingSample, "privateStorageKey" | "checksum">;
export function drawingSampleForCaregiver(sample: DrawingSample): CaregiverDrawingSample { const { privateStorageKey: _key, checksum: _checksum, ...safe } = sample; return safe; }

interface DrawingDatabase { samples: DrawingSample[] }
const dataDirectory = path.join(process.cwd(), "data");
const privateDirectory = path.join(dataDirectory, "private-drawings");
const databasePath = path.join(dataDirectory, "drawing-samples.json");
const activeAnalysisClaims = new Set<string>();

async function loadDatabase(): Promise<DrawingDatabase> { try { return JSON.parse(await readFile(databasePath, "utf8")) as DrawingDatabase; } catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { samples: [] }; throw error; } }
async function saveDatabase(database: DrawingDatabase) { await mkdir(dataDirectory, { recursive: true }); const temporary = `${databasePath}.${randomUUID()}.tmp`; await writeFile(temporary, JSON.stringify(database, null, 2), "utf8"); await rename(temporary, databasePath); }

export async function createDrawingSample(input: { profileId: string; sampleType: DrawingSampleType; childAge?: number; taskPrompt?: string; originalFileName: string; contentType: "image/jpeg" | "image/png"; content: Buffer; extension: "jpg" | "png" }) {
  const id = randomUUID(); const now = new Date().toISOString(); const privateStorageKey = `${id}.${input.extension}`;
  await mkdir(privateDirectory, { recursive: true }); await writeFile(path.join(privateDirectory, privateStorageKey), input.content);
  const sample: DrawingSample = { id, profileId: input.profileId, sampleType: input.sampleType, childAge: input.childAge, taskPrompt: input.taskPrompt, originalFileName: input.originalFileName || `drawing.${input.extension}`, contentType: input.contentType, byteSize: input.content.byteLength, privateStorageKey, checksum: createHash("sha256").update(input.content).digest("hex"), status: "uploaded", attempts: 0, createdAt: now, updatedAt: now };
  const database = await loadDatabase(); database.samples.push(sample); await saveDatabase(database); return sample;
}
export async function listDrawingSamples(profileIds: string[]) { const database = await loadDatabase(); return database.samples.filter((sample) => profileIds.includes(sample.profileId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
export async function findDrawingSample(sampleId: string, profileIds: string[]) { const database = await loadDatabase(); return database.samples.find((sample) => sample.id === sampleId && profileIds.includes(sample.profileId)) ?? null; }
export async function readDrawingSample(sample: DrawingSample) { return readFile(path.join(privateDirectory, sample.privateStorageKey)); }
export async function claimDrawingAnalysis(sampleId: string, profileIds: string[]) {
  if (activeAnalysisClaims.has(sampleId)) return { kind: "busy" as const };
  activeAnalysisClaims.add(sampleId);
  try {
    const database = await loadDatabase(); const index = database.samples.findIndex((sample) => sample.id === sampleId && profileIds.includes(sample.profileId));
    if (index < 0) return { kind: "not_found" as const };
    const current = database.samples[index];
    if (current.status === "analyzing") return { kind: "busy" as const };
    if (current.status === "analyzed" || current.status === "insufficient_evidence") return { kind: "complete" as const, sample: current };
    if (current.attempts >= 2) return { kind: "retries_exhausted" as const, sample: current };
    const sample = { ...current, status: "analyzing" as const, attempts: current.attempts + 1, failureCode: undefined, updatedAt: new Date().toISOString() };
    database.samples[index] = sample; await saveDatabase(database); return { kind: "claimed" as const, sample };
  } finally { activeAnalysisClaims.delete(sampleId); }
}
export async function completeDrawingAnalysis(sampleId: string, analysis: DrawingAnalysis, model: string) { const database = await loadDatabase(); const index = database.samples.findIndex((sample) => sample.id === sampleId); if (index < 0) return null; const now = new Date().toISOString(); const sample = { ...database.samples[index], status: analysis.status, analysis, provider: "openrouter" as const, model, analyzedAt: now, updatedAt: now, failureCode: undefined }; database.samples[index] = sample; await saveDatabase(database); return sample; }
export async function failDrawingAnalysis(sampleId: string, failureCode: string) { const database = await loadDatabase(); const index = database.samples.findIndex((sample) => sample.id === sampleId); if (index < 0) return null; const sample = { ...database.samples[index], status: "failed" as const, failureCode, updatedAt: new Date().toISOString() }; database.samples[index] = sample; await saveDatabase(database); return sample; }
export async function deleteDrawingSamples(profileId: string) { const database = await loadDatabase(); const targets = database.samples.filter((sample) => sample.profileId === profileId); for (const sample of targets) await unlink(path.join(privateDirectory, sample.privateStorageKey)).catch(() => undefined); database.samples = database.samples.filter((sample) => sample.profileId !== profileId); await saveDatabase(database); return targets.length; }
export async function deleteDrawingSample(sampleId: string, profileIds: string[]) { const database = await loadDatabase(); const target = database.samples.find((sample) => sample.id === sampleId && profileIds.includes(sample.profileId)); if (!target) return false; await unlink(path.join(privateDirectory, target.privateStorageKey)).catch(() => undefined); database.samples = database.samples.filter((sample) => sample.id !== sampleId); await saveDatabase(database); return true; }
