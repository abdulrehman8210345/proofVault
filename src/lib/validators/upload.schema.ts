import { z } from "zod";

import { DocumentKind, MovePhase } from "@/generated/prisma/enums";
import { ALLOWED_MIME_TYPES, MAX_FILES_PER_BATCH, MAX_UPLOAD_BYTES } from "@/lib/constants";

export const uploadFileSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.enum(ALLOWED_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES),
  sha256: z.string().regex(/^[a-f0-9]{64}$/, "Must be a lowercase SHA-256 hex digest"),
  kind: z.enum(DocumentKind).optional(),
  itemId: z.string().min(1).optional(),
  caseId: z.string().min(1).optional(),
  roomId: z.string().min(1).optional(),
  movePhase: z.enum(MovePhase).optional(),
});

export const signUploadsSchema = z.object({
  files: z.array(uploadFileSchema).min(1).max(MAX_FILES_PER_BATCH),
});

export const completeUploadSchema = z.object({
  documentId: z.string().min(1),
});

export type UploadFileInput = z.infer<typeof uploadFileSchema>;
export type SignUploadsInput = z.infer<typeof signUploadsSchema>;
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>;

export const updateDocumentMetaSchema = z.object({
  documentId: z.string().min(1),
  kind: z.enum(DocumentKind).optional(),
  itemId: z.string().min(1).nullable().optional(),
  caseId: z.string().min(1).nullable().optional(),
  roomId: z.string().min(1).nullable().optional(),
  movePhase: z.enum(MovePhase).nullable().optional(),
});

export type UpdateDocumentMetaInput = z.infer<typeof updateDocumentMetaSchema>;
