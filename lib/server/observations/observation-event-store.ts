import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ObservationEvent } from "@/lib/domain/entities";

interface ObservationEventDatabase { events: ObservationEvent[] }

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "observation-events.json");

async function loadDatabase(): Promise<ObservationEventDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as ObservationEventDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { events: [] }; throw error; }
}

async function saveDatabase(database: ObservationEventDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}

export async function saveObservationEvents(input: Array<Omit<ObservationEvent, "id" | "createdAt">>) {
  const database = await loadDatabase();
  const events = input.map((event) => ({ ...event, id: randomUUID(), createdAt: new Date().toISOString() }));
  database.events.push(...events);
  await saveDatabase(database);
  return events;
}

export async function listObservationEvents(sessionId: string) {
  const database = await loadDatabase();
  return database.events.filter((event) => event.sessionId === sessionId).sort((left, right) => left.startTimestampMs - right.startTimestampMs);
}

export async function deleteObservationEvents(sessionId: string) {
  const database = await loadDatabase();
  const initialLength = database.events.length;
  database.events = database.events.filter((event) => event.sessionId !== sessionId);
  await saveDatabase(database);
  return initialLength - database.events.length;
}
