import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MediaAsset } from "@/lib/domain/entities";

interface AssetDatabase { assets: MediaAsset[] }
const dataDirectory = path.join(process.cwd(), "data");
const mediaDirectory = path.join(dataDirectory, "private-media");
const databasePath = path.join(dataDirectory, "assets.json");

async function loadDatabase(): Promise<AssetDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as AssetDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { assets: [] }; throw error; }
}
async function saveDatabase(database: AssetDatabase) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8");
  await rename(temporaryPath, databasePath);
}
function extensionFor(contentType: string) {
  return ({ "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "image/jpeg": "jpg", "image/png": "png" } as Record<string, string>)[contentType];
}
export async function saveMediaAsset(sessionId: string, file: File, contentType: string) {
  const id = randomUUID();
  const content = Buffer.from(await file.arrayBuffer());
  const storageKey = `${id}.${extensionFor(contentType)}`;
  await mkdir(mediaDirectory, { recursive: true });
  await writeFile(path.join(mediaDirectory, storageKey), content);
  const asset: MediaAsset = { id, sessionId, mediaType: contentType.startsWith("video/") ? "video" : "image", originalFileName: file.name || `recording.${extensionFor(contentType)}`, contentType, byteSize: content.byteLength, privateStorageKey: storageKey, checksum: createHash("sha256").update(content).digest("hex"), createdAt: new Date().toISOString() };
  const database = await loadDatabase(); database.assets.push(asset); await saveDatabase(database); return asset;
}
export async function listMediaAssets(sessionId: string) {
  const database = await loadDatabase(); return database.assets.filter((asset) => asset.sessionId === sessionId);
}
export async function readMediaAsset(asset: MediaAsset) {
  return readFile(path.join(mediaDirectory, asset.privateStorageKey));
}
export async function deleteMediaAssets(sessionId: string) {
  const database = await loadDatabase(); const assets = database.assets.filter((asset) => asset.sessionId === sessionId);
  for (const asset of assets) { await unlink(path.join(mediaDirectory, asset.privateStorageKey)).catch(() => undefined); }
  database.assets = database.assets.filter((asset) => asset.sessionId !== sessionId); await saveDatabase(database); return assets.length;
}
