import type { DrawingSampleType } from "@/lib/domain/entities";

const maximumBytes = 10 * 1024 * 1024;
const maximumPixels = 24_000_000;
const maximumDimension = 8192;
const minimumDimension = 32;

type ValidatedDrawingImage = { content: Buffer; contentType: "image/jpeg" | "image/png"; width: number; height: number; extension: "jpg" | "png" };

function pngImage(buffer: Buffer): ValidatedDrawingImage | null {
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return null;
  let offset = 8;
  const chunks: Buffer[] = [buffer.subarray(0, 8)];
  let width = 0; let height = 0; let sawHeader = false; let sawEnd = false; let sawData = false;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset); const end = offset + 12 + length;
    if (end > buffer.length) return null;
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const chunk = buffer.subarray(offset, end);
    if (!sawHeader) {
      if (type !== "IHDR" || length !== 13) return null;
      width = buffer.readUInt32BE(offset + 8); height = buffer.readUInt32BE(offset + 12);
      const bitDepth = buffer[offset + 16]; const colorType = buffer[offset + 17];
      const allowedBitDepths: Record<number, number[]> = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
      if (!allowedBitDepths[colorType]?.includes(bitDepth) || buffer[offset + 18] !== 0 || buffer[offset + 19] !== 0 || buffer[offset + 20] > 1) return null;
      sawHeader = true;
    }
    if (type === "IHDR" || type === "IDAT" || type === "IEND" || /^[A-Z]/.test(type)) chunks.push(chunk);
    if (type === "IDAT") sawData = true;
    if (type === "IEND") { sawEnd = true; break; }
    offset = end;
  }
  if (!sawHeader || !sawData || !sawEnd) return null;
  return { content: Buffer.concat(chunks), contentType: "image/png", width, height, extension: "png" };
}

function jpegImage(buffer: Buffer): ValidatedDrawingImage | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  const chunks: Buffer[] = [buffer.subarray(0, 2)];
  let offset = 2; let width = 0; let height = 0; let sawStartOfScan = false;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1];
    if (marker === 0xd9) { chunks.push(buffer.subarray(offset, offset + 2)); break; }
    if (marker === 0xda) { chunks.push(buffer.subarray(offset)); sawStartOfScan = true; break; }
    const length = buffer.readUInt16BE(offset + 2); const end = offset + 2 + length;
    if (length < 2 || end > buffer.length) return null;
    const isMetadata = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!isMetadata) chunks.push(buffer.subarray(offset, end));
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xc3;
    if (isStartOfFrame && length >= 7) { height = buffer.readUInt16BE(offset + 5); width = buffer.readUInt16BE(offset + 7); }
    offset = end;
  }
  if (!sawStartOfScan || width === 0 || height === 0) return null;
  return { content: Buffer.concat(chunks), contentType: "image/jpeg", width, height, extension: "jpg" };
}

function validDimensions(width: number, height: number) {
  return width >= minimumDimension && height >= minimumDimension && width <= maximumDimension && height <= maximumDimension && width * height <= maximumPixels;
}

export async function validateDrawingImage(file: File | null): Promise<{ success: true; value: ValidatedDrawingImage } | { success: false; error: string }> {
  if (!file) return { success: false, error: "Select a JPEG or PNG image." };
  if (file.size === 0) return { success: false, error: "The selected image is empty." };
  if (file.size > maximumBytes) return { success: false, error: "The selected image exceeds the 10 MB limit." };
  const buffer = Buffer.from(await file.arrayBuffer());
  const image = pngImage(buffer) ?? jpegImage(buffer);
  if (!image) return { success: false, error: "Use a valid JPEG or PNG image. WebP is not enabled for this analysis provider." };
  if (!validDimensions(image.width, image.height)) return { success: false, error: "Use an image between 32 px and 8192 px per side, with at most 24 million pixels." };
  return { success: true, value: image };
}

export function validateDrawingDetails(input: { sampleType?: unknown; childAge?: unknown; taskPrompt?: unknown }) {
  const sampleType = input.sampleType;
  if (sampleType !== "handwriting" && sampleType !== "drawing" && sampleType !== "unsure") return { success: false as const, error: "Choose handwriting, drawing, or unsure." };
  const age = input.childAge === undefined || input.childAge === "" ? undefined : Number(input.childAge);
  if (age !== undefined && (!Number.isInteger(age) || age < 0 || age > 25)) return { success: false as const, error: "Child age must be a whole number from 0 to 25." };
  const taskPrompt = typeof input.taskPrompt === "string" ? input.taskPrompt.trim() : "";
  if (taskPrompt.length > 500) return { success: false as const, error: "The original task prompt must be 500 characters or fewer." };
  return { success: true as const, value: { sampleType: sampleType as DrawingSampleType, childAge: age, taskPrompt: taskPrompt || undefined } };
}
