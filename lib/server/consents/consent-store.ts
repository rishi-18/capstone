import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ConsentRecord } from "@/lib/domain/entities";

interface ConsentDatabase { consents: ConsentRecord[] }

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "consents.json");

async function loadDatabase(): Promise<ConsentDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as ConsentDatabase; }
  catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { consents: [] };
    throw error;
  }
}

async function saveDatabase(database: ConsentDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}

export async function listConsents(profileId: string, caregiverId: string) {
  const database = await loadDatabase();
  return database.consents
    .filter((consent) => consent.profileId === profileId && consent.caregiverId === caregiverId)
    .sort((left, right) => right.acceptedAt.localeCompare(left.acceptedAt));
}

export async function createConsent(profileId: string, caregiverId: string) {
  const database = await loadDatabase();
  const consent: ConsentRecord = {
    id: randomUUID(), profileId, caregiverId, consentVersion: "1.0", acceptedAt: new Date().toISOString()
  };
  database.consents.push(consent);
  await saveDatabase(database);
  return consent;
}

export async function withdrawConsent(profileId: string, consentId: string, caregiverId: string) {
  const database = await loadDatabase();
  const index = database.consents.findIndex((consent) => consent.id === consentId && consent.profileId === profileId && consent.caregiverId === caregiverId);
  if (index === -1) return null;
  const current = database.consents[index];
  if (current.withdrawnAt) return current;
  const updated: ConsentRecord = { ...current, withdrawnAt: new Date().toISOString() };
  database.consents[index] = updated;
  await saveDatabase(database);
  return updated;
}

export async function deleteConsents(profileId: string, caregiverId: string) {
  const database = await loadDatabase();
  const initialLength = database.consents.length;
  database.consents = database.consents.filter((consent) => !(consent.profileId === profileId && consent.caregiverId === caregiverId));
  await saveDatabase(database);
  return initialLength - database.consents.length;
}
