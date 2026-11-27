import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export interface StoredDescriptor {
  id: string; sessionId: string; assetId: string; evidenceFrameId?: string; name: string; value: number | string | null;
  units?: string; availability: "available" | "unavailable"; qualityStatus: string; limitation: string; algorithmVersion: string;
}

const databasePath = path.join(process.cwd(), "data", "descriptors.json");
export async function listDescriptors(sessionId: string): Promise<StoredDescriptor[]> {
  try {
    const payload = JSON.parse(await readFile(databasePath, "utf8")) as { descriptors: StoredDescriptor[] };
    return payload.descriptors.filter((descriptor) => descriptor.sessionId === sessionId);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
export async function deleteDescriptors(sessionId: string) {
  try {
    const payload = JSON.parse(await readFile(databasePath, "utf8")) as { descriptors: StoredDescriptor[] };
    const initialLength = payload.descriptors.length; payload.descriptors = payload.descriptors.filter((descriptor) => descriptor.sessionId !== sessionId);
    const temporary = `${databasePath}.delete.tmp`; await mkdir(path.dirname(databasePath), { recursive: true }); await writeFile(temporary, JSON.stringify(payload, null, 2)); await rename(temporary, databasePath); return initialLength - payload.descriptors.length;
  } catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0; throw error; }
}
