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
import type { UploadFileInput } from "@/lib/validators/upload.schema";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import { ConflictError, IntegrityError, NotFoundError, QuotaError } from "@/server/errors";
import { classifyDocument } from "@/server/ai/extraction/classify-document";
import { extractFields, isExtractableKind } from "@/server/ai/extraction/extract-fields";
import type { AiRunSubject } from "@/server/ai/track-ai-run";
import { assertContentMatchesDeclaredType } from "@/server/ai/extraction/detect-file-type";
import { extractContent } from "@/server/ai/extraction/extract-text";
import {
  computeObjectSha256,
  createDownloadUrl,
  createUploadUrl,
  downloadObject,
  headObject,
  type SignedUpload,
} from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import { documentUploaded } from "@/server/inngest/events";
import { inngest } from "@/server/inngest/client";
import { createLogger } from "@/server/logger";
import { getDocumentLimit } from "@/server/modules/billing/billing.entitlements";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import {
  caseBelongsToUser,
  createPendingDocuments,
  findDocumentForUser,
  itemBelongsToUser,
  markDocumentFailed,
  markDocumentProcessing,
  markHashVerified,
  markDocumentUploaded,
  roomBelongsToUser,
  saveClassification,
  saveExtractedText,
  saveExtraction,
} from "./documents.repository";

export type SignedDocumentUpload = SignedUpload & { documentId: string };

function documentRunSubject(userId: string, documentId: string): AiRunSubject {
  return { userId, subjectType: EVIDENCE_SUBJECT.DOCUMENT, subjectId: documentId };
}

function uniqueDefined(values: Array<string | undefined>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

function defaultKind(mimeType: string): DocumentKind {
  return mimeType === "message/rfc822" ? DocumentKind.EMAIL : DocumentKind.OTHER;
}

async function assertLinksBelongToUser(userId: string, files: UploadFileInput[]): Promise<void> {
  const checks = [
    ...uniqueDefined(files.map((file) => file.itemId)).map((id) => itemBelongsToUser(userId, id)),
    ...uniqueDefined(files.map((file) => file.caseId)).map((id) => caseBelongsToUser(userId, id)),
    ...uniqueDefined(files.map((file) => file.roomId)).map((id) => roomBelongsToUser(userId, id)),
  ];

  const results = await Promise.all(checks);
  if (results.includes(false)) throw new NotFoundError();
}

export async function requestUploadUrls(
  userId: string,
  files: UploadFileInput[],
): Promise<SignedDocumentUpload[]> {
  await assertLinksBelongToUser(userId, files);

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
          kind: file.kind ?? defaultKind(file.mimeType),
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

  return Promise.all(
    uploads.map(async ({ documentId, storageKey, file }) => ({
      documentId,
      ...(await createUploadUrl({
        key: storageKey,
        contentType: file.mimeType,
        sizeBytes: file.sizeBytes,
      })),
    })),
  );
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
    await markDocumentFailed(userId, documentId, "The uploaded file size did not match.");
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

export async function beginDocumentProcessing(
  userId: string,
  documentId: string,
): Promise<{ proceed: boolean }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.status === DocumentStatus.PROCESSING) return { proceed: true };
  if (document.status !== DocumentStatus.UPLOADED) return { proceed: false };

  const started = await markDocumentProcessing(userId, documentId);
  return { proceed: started };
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

export async function verifyDocumentHash(
  userId: string,
  documentId: string,
): Promise<{ verified: true }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.hashVerifiedAt) return { verified: true };

  const actualSha256 = await computeObjectSha256(document.storageKey);

  if (actualSha256 !== document.sha256) {
    await markDocumentFailed(userId, documentId, "The file did not match its fingerprint.");
    throw new IntegrityError("The file did not match its fingerprint.");
  }

  await withTransaction(async (tx) => {
    const marked = await markHashVerified(userId, documentId, tx);
    if (!marked) return;

    await appendEvent(
      {
        userId,
        type: EvidenceEventType.DOCUMENT_VERIFIED,
        subjectType: EVIDENCE_SUBJECT.DOCUMENT,
        subjectId: documentId,
        payload: { documentId, sha256: actualSha256 },
      },
      tx,
    );
  });

  return { verified: true };
}

export async function extractDocumentText(
  userId: string,
  documentId: string,
): Promise<{ characterCount: number }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.extractedText !== null) return { characterCount: document.extractedText.length };
  if (document.kind === DocumentKind.PHOTO) return { characterCount: 0 };

  const bytes = await downloadObject(document.storageKey);
  await assertContentMatchesDeclaredType(bytes, document.mimeType);

  const { text, pageCount } = await extractContent(
    bytes,
    document.mimeType,
    documentRunSubject(userId, documentId),
  );
  await saveExtractedText(userId, documentId, { extractedText: text, pageCount });

  return { characterCount: text.length };
}

export async function classifyDocumentKind(
  userId: string,
  documentId: string,
): Promise<{ kind: DocumentKind; classified: boolean }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const alreadyClassified = document.classificationConfidence !== null;
  const hasText = Boolean(document.extractedText?.trim());
  if (document.kind !== DocumentKind.OTHER || alreadyClassified || !hasText) {
    return { kind: document.kind, classified: false };
  }

  const classification = await classifyDocument(
    document.extractedText ?? "",
    documentRunSubject(userId, documentId),
  );
  await saveClassification(userId, documentId, classification);

  return { kind: classification.kind, classified: true };
}

export async function extractDocumentFields(
  userId: string,
  documentId: string,
): Promise<{ extracted: boolean }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const hasText = Boolean(document.extractedText?.trim());
  if (document.extraction !== null || !hasText || !isExtractableKind(document.kind)) {
    return { extracted: false };
  }

  const { fields, promptVersion } = await extractFields(
    document.kind,
    document.extractedText ?? "",
    documentRunSubject(userId, documentId),
  );
  await saveExtraction(userId, documentId, { kind: document.kind, promptVersion, fields });

  return { extracted: true };
}

export async function failDocumentProcessing(userId: string, documentId: string): Promise<void> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document || document.status === DocumentStatus.FAILED) return;

  await markDocumentFailed(
    userId,
    documentId,
    "We could not process this document. You can try again.",
  );
}
