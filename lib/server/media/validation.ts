const ALLOWED_CONTENT_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime", "image/jpeg", "image/png"]);
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

function hasSequence(bytes: Uint8Array, sequence: number[]) {
  return bytes.some((_, start) => start <= bytes.length - sequence.length && sequence.every((candidate, offset) => bytes[start + offset] === candidate));
}

function detectedContentType(bytes: Uint8Array, originalName: string, declaredType: string) {
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (bytes.length >= 4 && [26, 69, 223, 163].every((value, index) => bytes[index] === value)) return "video/webm";
  if (hasSequence(bytes, [102, 116, 121, 112])) return declaredType === "video/quicktime" || originalName.toLowerCase().endsWith(".mov") ? "video/quicktime" : "video/mp4";
  return null;
}

export async function validateMediaFile(file: File | null) {
  if (!file) return { success: false as const, error: "Select a video or image file." };
  if (file.size === 0) return { success: false as const, error: "The selected file is empty." };
  if (file.size > MAX_UPLOAD_BYTES) return { success: false as const, error: "The selected file exceeds the 100 MB upload limit." };
  const header = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  const contentType = detectedContentType(header, file.name, file.type);
  if (!contentType || !ALLOWED_CONTENT_TYPES.has(contentType)) return { success: false as const, error: "Use a valid MP4, WebM, MOV, JPEG, or PNG file." };
  return { success: true as const, value: file, contentType };
}
