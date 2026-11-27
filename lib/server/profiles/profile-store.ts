import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ChildProfile } from "@/lib/domain/entities";

interface ProfileDatabase {
  profiles: ChildProfile[];
}

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "profiles.json");

async function loadDatabase(): Promise<ProfileDatabase> {
  try {
    return JSON.parse(await readFile(databasePath, "utf8")) as ProfileDatabase;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { profiles: [] };
    throw error;
  }
}

async function saveDatabase(database: ProfileDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}

export async function listProfiles(caregiverId: string) {
  const database = await loadDatabase();
  return database.profiles.filter((profile) => profile.caregiverId === caregiverId);
}

export async function findProfile(profileId: string, caregiverId: string) {
  const database = await loadDatabase();
  return database.profiles.find((profile) => profile.id === profileId && profile.caregiverId === caregiverId) ?? null;
}

export async function createProfile(input: Omit<ChildProfile, "id" | "createdAt" | "updatedAt">) {
  const database = await loadDatabase();
  const now = new Date().toISOString();
  const profile: ChildProfile = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
  database.profiles.push(profile);
  await saveDatabase(database);
  return profile;
}

export async function updateProfile(
  profileId: string,
  caregiverId: string,
  changes: Pick<ChildProfile, "displayName" | "dateOfBirth" | "languageContext">
) {
  const database = await loadDatabase();
  const index = database.profiles.findIndex((profile) => profile.id === profileId && profile.caregiverId === caregiverId);
  if (index === -1) return null;
  const current = database.profiles[index];
  const updated: ChildProfile = { ...current, ...changes, updatedAt: new Date().toISOString() };
  database.profiles[index] = updated;
  await saveDatabase(database);
  return updated;
}

export async function deleteProfile(profileId: string, caregiverId: string) {
  const database = await loadDatabase();
  const initialLength = database.profiles.length;
  database.profiles = database.profiles.filter((profile) => !(profile.id === profileId && profile.caregiverId === caregiverId));
  if (database.profiles.length === initialLength) return false;
  await saveDatabase(database);
  return true;
}
