import "server-only";

import { fileTypeFromBuffer } from "file-type";

import { ValidationError } from "@/server/errors";

const SIGNATURE_CHECKED_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function assertContentMatchesDeclaredType(
  bytes: Uint8Array,
  declaredMimeType: string,
): Promise<void> {
  if (!SIGNATURE_CHECKED_TYPES.has(declaredMimeType)) return;

  const detected = await fileTypeFromBuffer(bytes);
  if (detected?.mime !== declaredMimeType) {
    throw new ValidationError("The file content does not match its declared type.");
  }
}
