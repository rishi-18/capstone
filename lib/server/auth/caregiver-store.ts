import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Caregiver } from "@/lib/domain/entities";

interface StoredCaregiver extends Caregiver {
  passwordHash: string;
}

interface CaregiverDatabase {
  caregivers: StoredCaregiver[];
}

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "caregivers.json");

async function loadDatabase(): Promise<CaregiverDatabase> {
  try {
    return JSON.parse(await readFile(databasePath, "utf8")) as CaregiverDatabase;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { caregivers: [] };
    throw error;
  }
}

async function saveDatabase(database: CaregiverDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}

export function publicCaregiver(caregiver: StoredCaregiver): Caregiver {
  const { passwordHash: _passwordHash, ...publicRecord } = caregiver;
  return publicRecord;
}

export async function findCaregiverByEmail(email: string) {
  const database = await loadDatabase();
  return database.caregivers.find((caregiver) => caregiver.email === email.toLowerCase()) ?? null;
}

export async function findCaregiverById(id: string) {
  const database = await loadDatabase();
  return database.caregivers.find((caregiver) => caregiver.id === id) ?? null;
}

export async function createCaregiver(input: {
  email: string;
  displayName: string;
  passwordHash: string;
}) {
  const database = await loadDatabase();
  const caregiver: StoredCaregiver = {
    id: randomUUID(),
    email: input.email.toLowerCase(),
    displayName: input.displayName,
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString()
  };
  database.caregivers.push(caregiver);
  await saveDatabase(database);
  return caregiver;
}
