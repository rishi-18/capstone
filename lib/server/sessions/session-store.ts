import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Session } from "@/lib/domain/entities";

interface SessionDatabase { sessions: Session[] }
const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "sessions.json");

async function loadDatabase(): Promise<SessionDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as SessionDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { sessions: [] }; throw error; }
}
async function saveDatabase(database: SessionDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}
export async function createSession(input: Omit<Session, "id" | "state">) {
  const database = await loadDatabase();
  const session: Session = { ...input, id: randomUUID(), state: "received" };
  database.sessions.push(session); await saveDatabase(database); return session;
}
export async function listSessions(profileIds: string[]) {
  const database = await loadDatabase();
  return database.sessions.filter((session) => profileIds.includes(session.profileId)).sort((left, right) => right.captureDate.localeCompare(left.captureDate));
}
export async function findSession(sessionId: string, profileIds: string[]) {
  const database = await loadDatabase();
  return database.sessions.find((session) => session.id === sessionId && profileIds.includes(session.profileId)) ?? null;
}
export async function updateSessionState(sessionId: string, state: Session["state"]) {
  const database = await loadDatabase();
  const index = database.sessions.findIndex((session) => session.id === sessionId);
  if (index === -1) return null;
  database.sessions[index] = { ...database.sessions[index], state };
  await saveDatabase(database);
  return database.sessions[index];
}
export async function deleteSession(sessionId: string, profileIds: string[]) {
  const database = await loadDatabase();
  const initialLength = database.sessions.length;
  database.sessions = database.sessions.filter((session) => !(session.id === sessionId && profileIds.includes(session.profileId)));
  if (database.sessions.length === initialLength) return false;
  await saveDatabase(database); return true;
}
