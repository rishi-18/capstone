import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ReportExplanation {
  id: string; sessionId: string; model: string; createdAt: string;
  kind?: "standard" | "limited-observation" | "processing-failure";
  summary: string; descriptorExplanations: Array<{ descriptorId: string; explanation: string; limitation: string }>;
  limitations: string[]; safetyNotice: string;
}
interface ExplanationDatabase { explanations: ReportExplanation[] }
const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "report-explanations.json");
async function loadDatabase(): Promise<ExplanationDatabase> {
  try { return JSON.parse(await readFile(databasePath, "utf8")) as ExplanationDatabase; }
  catch (error: unknown) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return { explanations: [] }; throw error; }
}
async function saveDatabase(database: ExplanationDatabase) {
  await mkdir(dataDirectory, { recursive: true }); const temporaryPath = `${databasePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8"); await rename(temporaryPath, databasePath);
}
export async function saveExplanation(input: Omit<ReportExplanation, "id" | "createdAt">) {
  const database = await loadDatabase(); const explanation = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
  database.explanations = database.explanations.filter((item) => item.sessionId !== input.sessionId);
  database.explanations.push(explanation); await saveDatabase(database); return explanation;
}
export async function findExplanation(sessionId: string) {
  const database = await loadDatabase(); return database.explanations.find((item) => item.sessionId === sessionId) ?? null;
}
export async function deleteExplanation(sessionId: string) {
  const database = await loadDatabase(); const initialLength = database.explanations.length; database.explanations = database.explanations.filter((item) => item.sessionId !== sessionId); await saveDatabase(database); return initialLength - database.explanations.length;
}
