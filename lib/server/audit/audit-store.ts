import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export interface AuditEvent {
  id: string;
  eventType: "session_deleted" | "profile_deleted" | "report_accessed" | "explanation_accessed" | "explanation_generated" | "explanation_regenerated" | "drawing_sample_uploaded" | "drawing_analysis_generated" | "drawing_analysis_failed" | "drawing_sample_deleted";
  caregiverId: string;
  subjectId: string;
  createdAt: string;
}

interface AuditDatabase { events: AuditEvent[] }
const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "audit-events.json");
let pendingWrite: Promise<void> = Promise.resolve();

async function loadDatabase(): Promise<AuditDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as AuditDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { events: [] }; throw error; }
}
async function saveDatabase(database: AuditDatabase) {
  await mkdir(dataDirectory, { recursive: true }); const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8"); await rename(temporaryPath, databasePath);
}

export async function recordAuditEvent(eventType: AuditEvent["eventType"], caregiverId: string, subjectId: string) {
  const task = pendingWrite.then(async () => {
    const database = await loadDatabase();
    const event: AuditEvent = { id: randomUUID(), eventType, caregiverId, subjectId, createdAt: new Date().toISOString() };
    database.events.push(event);
    await saveDatabase(database);
    return event;
  });
  pendingWrite = task.then(() => undefined, () => undefined);
  return task;
}
