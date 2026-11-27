import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProcessingJob } from "@/lib/domain/entities";

interface JobDatabase { jobs: ProcessingJob[] }
const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "jobs.json");

async function loadDatabase(): Promise<JobDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as JobDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { jobs: [] }; throw error; }
}
async function saveDatabase(database: JobDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}
export async function createQueuedJob(sessionId: string) {
  const database = await loadDatabase();
  const existing = database.jobs.find((job) => job.sessionId === sessionId && ["queued", "running"].includes(job.state));
  if (existing) return { job: existing, created: false };
  const job: ProcessingJob = { id: randomUUID(), sessionId, state: "queued", queuedAt: new Date().toISOString() };
  database.jobs.push(job); await saveDatabase(database); return { job, created: true };
}
export async function findJob(jobId: string, sessionIds: string[]) {
  const database = await loadDatabase(); return database.jobs.find((job) => job.id === jobId && sessionIds.includes(job.sessionId)) ?? null;
}
export async function findLatestJobForSession(sessionId: string) {
  const database = await loadDatabase();
  return database.jobs.filter((job) => job.sessionId === sessionId).sort((left, right) => right.queuedAt.localeCompare(left.queuedAt))[0] ?? null;
}
export async function deleteJobs(sessionId: string) {
  const database = await loadDatabase(); const initialLength = database.jobs.length; database.jobs = database.jobs.filter((job) => job.sessionId !== sessionId); await saveDatabase(database); return initialLength - database.jobs.length;
}
