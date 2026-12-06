import "server-only";

import type { Document } from "@/generated/prisma/client";
import type { AiRunSubject } from "@/server/ai/ai-runs";
import { assertContentMatchesDeclaredType } from "@/server/ai/extraction/detect-file-type";
import { extractTextWithVision } from "@/server/ai/extraction/vision-ocr";
import { ValidationError } from "@/server/errors";
import { downloadObject, putObject } from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import { createLogger } from "@/server/logger";

import { savePhotoProcessing } from "./documents.repository";
import { createThumbnail, readCapturedAt } from "./photo-metadata";

const logger = createLogger({ module: "photo-processing" });

const THUMBNAIL_FILENAME = "thumbnail.webp";
const THUMBNAIL_MIME_TYPE = "image/webp";

async function describePhoto(
  bytes: Uint8Array,
  mimeType: string,
  subject: AiRunSubject,
): Promise<string> {
  try {
    return await extractTextWithVision({ bytes, mimeType, subject, includeDescription: true });
  } catch (error) {
    logger.warn({ err: error, event: "photo.description_failed" }, "Photo description unavailable");
    return "";
  }
}

export async function processPhotoDocument(
  document: Document,
  subject: AiRunSubject,
): Promise<{ characterCount: number }> {
  if (!document.mimeType.startsWith("image/")) {
    throw new ValidationError("A room photo must be an image.");
  }

  const bytes = await downloadObject(document.storageKey);
  await assertContentMatchesDeclaredType(bytes, document.mimeType);

  const [capturedAt, thumbnail] = await Promise.all([
    document.capturedAt ? Promise.resolve(document.capturedAt) : readCapturedAt(bytes),
    createThumbnail(bytes).catch(() => {
      throw new ValidationError("This image could not be read.");
    }),
  ]);

  const thumbnailKey = buildStorageKey({
    userId: document.userId,
    documentId: document.id,
    filename: THUMBNAIL_FILENAME,
    date: document.createdAt,
  });
  await putObject({ key: thumbnailKey, body: thumbnail, contentType: THUMBNAIL_MIME_TYPE });

  const description = await describePhoto(bytes, document.mimeType, subject);
  await savePhotoProcessing(document.userId, document.id, { capturedAt, thumbnailKey, description });

  return { characterCount: description.length };
}
