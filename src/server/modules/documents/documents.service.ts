import "server-only";

import { randomUUID } from "node:crypto";

import {
  DocumentKind,
  DocumentSource,
  DocumentStatus,
  EvidenceEventType,
  UsageMetric,
} from "@/generated/prisma/enums";
import { LIFETIME_PERIOD_KEY } from "@/lib/constants";
import type { UpdateDocumentMetaInput, UploadFileInput } from "@/lib/validators/upload.schema";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import {
  ConflictError,
  IntegrityError,
  NotFoundError,
  ProviderError,
  QuotaError,
} from "@/server/errors";
import { updateChunkLinks } from "@/server/db/sql/update-chunk-links";
import { findRoomForUser } from "@/server/modules/cases/cases.repository";
import {
  createDownloadUrl,
  createUploadUrl,
  deleteObject,
  headObject,
  type SignedUpload,
} from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import { documentUploaded } from "@/server/inngest/events";
import { inngest } from "@/server/inngest/client";
import { createLogger } from "@/server/logger";
import { getDocumentLimit } from "@/server/modules/billing/billing.entitlements";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { enforceRateLimit } from "@/server/security/rate-limit";

import { failDocument } from "./document-processing.service";
import {
  caseBelongsToUser,
  createPendingDocuments,
  findDocumentForUser,
  findExistingDocumentsBySha256,
  isDocumentPartOfSentClaim,
  itemBelongsToUser,
  markDocumentDeleted,
  markDocumentUploaded,
  markFailedDocumentForRetry,
  removeDocumentDerivedData,
  roomBelongsToUser,
  updateDocumentLinks,
} from "./documents.repository";

export type SignedDocumentUpload = SignedUpload & { documentId: string };

function uniqueDefined(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function defaultKind(file: Pick<UploadFileInput, "mimeType" | "roomId">): DocumentKind {
  if (file.roomId) return DocumentKind.PHOTO;
  return file.mimeType === "message/rfc822" ? DocumentKind.EMAIL : DocumentKind.OTHER;
}

type LinkedIds = Pick<UploadFileInput, "itemId" | "caseId" | "roomId">;

async function assertLinksBelongToUser(userId: string, files: LinkedIds[]): Promise<void> {
  const checks = [
    ...uniqueDefined(files.map((file) => file.itemId)).map((id) => itemBelongsToUser(userId, id)),
    ...uniqueDefined(files.map((file) => file.caseId)).map((id) => caseBelongsToUser(userId, id)),
    ...uniqueDefined(files.map((file) => file.roomId)).map((id) => roomBelongsToUser(userId, id)),
  ];

  const results = await Promise.all(checks);
  if (results.includes(false)) throw new NotFoundError();
}

export type DuplicateUpload = { sha256: string; documentId: string };

export type UploadUrlsResult = { uploads: SignedDocumentUpload[]; duplicates: DuplicateUpload[] };

function hasLinkTarget(file: LinkedIds): boolean {
  return Boolean(file.itemId || file.caseId || file.roomId);
}

async function findDuplicates(userId: string, files: UploadFileInput[]): Promise<DuplicateUpload[]> {
  const unlinked = files.filter((file) => !hasLinkTarget(file));
  if (unlinked.length === 0) return [];

  const existing = await findExistingDocumentsBySha256(
    userId,
    unlinked.map((file) => file.sha256),
  );
  const firstBySha = new Map<string, string>();
  for (const document of existing) {
    if (!firstBySha.has(document.sha256)) firstBySha.set(document.sha256, document.id);
  }

  return [...firstBySha].map(([sha256, documentId]) => ({ sha256, documentId }));
}

export async function requestUploadUrls(
  userId: string,
  requested: UploadFileInput[],
): Promise<UploadUrlsResult> {
  await enforceRateLimit(userId, "UPLOAD_SIGN");
  await assertLinksBelongToUser(userId, requested);

  const duplicates = await findDuplicates(userId, requested);
  const duplicateHashes = new Set(duplicates.map((duplicate) => duplicate.sha256));
  const files = requested.filter((file) => hasLinkTarget(file) || !duplicateHashes.has(file.sha256));
  if (files.length === 0) return { uploads: [], duplicates };

  const quota = await consumeQuota({
    userId,
    metric: UsageMetric.DOCUMENTS,
    periodKey: LIFETIME_PERIOD_KEY,
    limit: await getDocumentLimit(userId),
    amount: files.length,
  });
  if (!quota.allowed) throw new QuotaError("You have reached your document limit.");

  const uploads = files.map((file) => {
    const documentId = randomUUID();
    const storageKey = buildStorageKey({ userId, documentId, filename: file.filename });
    return { documentId, storageKey, file };
  });

  try {
    await withTransaction(async (tx) => {
      await createPendingDocuments(
        uploads.map(({ documentId, storageKey, file }) => ({
          id: documentId,
          userId,
          itemId: file.itemId,
          caseId: file.caseId,
          roomId: file.roomId,
          movePhase: file.movePhase,
          kind: file.kind ?? defaultKind(file),
          source: DocumentSource.UPLOAD,
          originalFilename: file.filename,
          mimeType: file.mimeType,
          sizeBytes: file.sizeBytes,
          storageKey,
          sha256: file.sha256,
        })),
        tx,
      );

      for (const { documentId, file } of uploads) {
        await appendEvent(
          {
            userId,
            type: EvidenceEventType.DOCUMENT_UPLOADED,
            subjectType: EVIDENCE_SUBJECT.DOCUMENT,
            subjectId: documentId,
            payload: {
              documentId,
              sha256: file.sha256,
              sizeBytes: file.sizeBytes,
              mimeType: file.mimeType,
            },
          },
          tx,
        );
      }
    });
  } catch (error) {
    await refundQuota({
      userId,
      metric: UsageMetric.DOCUMENTS,
      periodKey: LIFETIME_PERIOD_KEY,
      amount: files.length,
    });
    throw error;
  }

  createLogger({ module: "documents", userId }).info(
    { event: "documents.upload_signed", count: files.length },
    "Upload URLs issued",
  );

  const signed = await Promise.all(
    uploads.map(async ({ documentId, storageKey, file }) => ({
      documentId,
      ...(await createUploadUrl({
        key: storageKey,
        contentType: file.mimeType,
        sizeBytes: file.sizeBytes,
      })),
    })),
  );

  return { uploads: signed, duplicates };
}

export async function completeUpload(
  userId: string,
  documentId: string,
): Promise<{ status: DocumentStatus }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.status !== DocumentStatus.PENDING_UPLOAD) {
    return { status: document.status };
  }

  const stored = await headObject(document.storageKey);
  if (!stored) throw new ConflictError("The file has not finished uploading.");

  if (stored.sizeBytes !== document.sizeBytes) {
    await failDocument(userId, documentId, "The uploaded file size did not match.");
    throw new IntegrityError("The uploaded file size did not match.");
  }

  await markDocumentUploaded(userId, documentId);
  await requestProcessing(userId, documentId);

  return { status: DocumentStatus.UPLOADED };
}

export async function requestProcessing(userId: string, documentId: string): Promise<void> {
  try {
    await inngest.send(documentUploaded.create({ documentId, userId }));
  } catch (error) {
    createLogger({ module: "documents", userId }).error(
      { err: error, event: "documents.processing_not_queued", documentId },
      "Could not queue document processing",
    );
  }
}

export async function getDocumentDownloadUrl(
  userId: string,
  documentId: string,
  inline: boolean,
): Promise<string> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document || document.status === DocumentStatus.PENDING_UPLOAD) throw new NotFoundError();

  return createDownloadUrl({
    key: document.storageKey,
    filename: document.originalFilename,
    inline,
  });
}

export async function getDocumentThumbnailUrl(userId: string, documentId: string): Promise<string> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document?.thumbnailKey) throw new NotFoundError();

  return createDownloadUrl({
    key: document.thumbnailKey,
    filename: "thumbnail.webp",
    inline: true,
  });
}

export async function updateDocumentMeta(userId: string, input: UpdateDocumentMetaInput) {
  const document = await findDocumentForUser(userId, input.documentId);
  if (!document) throw new NotFoundError();

  const itemId = input.itemId === undefined ? document.itemId : input.itemId;
  const kind = input.kind ?? document.kind;
  let caseId = input.caseId === undefined ? document.caseId : input.caseId;
  const roomId = input.roomId === undefined ? document.roomId : input.roomId;

  await assertLinksBelongToUser(userId, [
    { itemId: itemId ?? undefined, caseId: caseId ?? undefined, roomId: roomId ?? undefined },
  ]);

  if (roomId) {
    const room = await findRoomForUser(userId, roomId);
    if (!room) throw new NotFoundError();
    if (caseId && caseId !== room.caseId) {
      throw new ConflictError("That room belongs to a different case.");
    }
    caseId = room.caseId;
  }

  const movePhase =
    kind === DocumentKind.PHOTO && roomId
      ? input.movePhase === undefined
        ? document.movePhase
        : input.movePhase
      : null;

  return withTransaction(async (tx) => {
    const updated = await updateDocumentLinks(
      userId,
      document.id,
      { kind, itemId, caseId, roomId, movePhase },
      tx,
    );
    await updateChunkLinks({ userId, documentId: document.id, itemId, caseId, kind, db: tx });

    return updated;
  });
}

async function deleteStoredFile(userId: string, key: string): Promise<void> {
  try {
    await deleteObject(key);
  } catch (error) {
    createLogger({ module: "documents", userId }).error(
      { err: error, event: "documents.file_not_deleted", key },
      "Could not delete the stored file",
    );
  }
}

export async function softDeleteDocument(userId: string, documentId: string): Promise<void> {
  await enforceRateLimit(userId, "MUTATION");

  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (await isDocumentPartOfSentClaim(userId, documentId)) {
    throw new ConflictError("This document is part of a claim that was approved or sent.");
  }

  await withTransaction(async (tx) => {
    const deleted = await markDocumentDeleted(
      userId,
      documentId,
      Object.values(DocumentStatus).filter((status) => status !== DocumentStatus.DELETED),
      tx,
    );
    if (!deleted) throw new NotFoundError();

    await removeDocumentDerivedData(userId, documentId, tx);
    await appendEvent(
      {
        userId,
        type: EvidenceEventType.DOCUMENT_DELETED,
        subjectType: EVIDENCE_SUBJECT.DOCUMENT,
        subjectId: documentId,
        payload: { documentId, sha256: document.sha256, reason: "user_deleted" },
      },
      tx,
    );
  });

  await deleteStoredFile(userId, document.storageKey);
  if (document.thumbnailKey) await deleteStoredFile(userId, document.thumbnailKey);
}

export async function retryProcessing(userId: string, documentId: string): Promise<void> {
  await enforceRateLimit(userId, "MUTATION");

  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();
  if (document.status !== DocumentStatus.FAILED) {
    throw new ConflictError("Only a failed document can be retried.");
  }

  const chargesQuota = document.source === DocumentSource.UPLOAD;
  const quotaKey = { userId, metric: UsageMetric.DOCUMENTS, periodKey: LIFETIME_PERIOD_KEY };

  if (chargesQuota) {
    const quota = await consumeQuota({ ...quotaKey, limit: await getDocumentLimit(userId) });
    if (!quota.allowed) throw new QuotaError("You have reached your document limit.");
  }

  if (!(await markFailedDocumentForRetry(userId, documentId))) {
    if (chargesQuota) await refundQuota({ ...quotaKey, amount: 1 });
    throw new ConflictError("Only a failed document can be retried.");
  }

  try {
    await inngest.send(documentUploaded.create({ documentId, userId }));
  } catch (error) {
    await failDocument(userId, documentId, document.errorMessage ?? "Processing failed.");
    createLogger({ module: "documents", userId }).error(
      { err: error, event: "documents.retry_not_queued", documentId },
      "Could not queue the retry",
    );
    throw new ProviderError();
  }
}
