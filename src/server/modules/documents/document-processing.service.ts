import "server-only";

import type { AiRunSubject } from "@/server/ai/ai-runs";
import { classifyDocument } from "@/server/ai/chains/classify-document.chain";
import { extractFields, isExtractableKind } from "@/server/ai/chains/extract-fields.chain";
import { chunkDocument } from "@/server/ai/chunking/chunk-document";
import { embedDocumentTexts, getEmbeddingMetadata } from "@/server/ai/embeddings";
import { assertContentMatchesDeclaredType } from "@/server/ai/extraction/detect-file-type";
import { extractContent } from "@/server/ai/extraction/extract-text";
import {
  DocumentKind,
  DocumentSource,
  DocumentStatus,
  EvidenceEventType,
  UsageMetric,
} from "@/generated/prisma/enums";
import { LIFETIME_PERIOD_KEY } from "@/lib/constants";
import { insertChunks } from "@/server/db/sql/insert-chunks";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import { IntegrityError, NotFoundError } from "@/server/errors";
import { computeObjectSha256, downloadObject } from "@/server/integrations/storage";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import {
  findAttachmentDocumentIds,
  findDocumentForUser,
  markDocumentFailed,
  markDocumentFinal,
  markDocumentProcessing,
  markHashVerified,
  saveClassification,
  saveExtractedText,
  saveExtraction,
} from "./documents.repository";
import { autoLinkDocumentToItem } from "./documents.autolink";
import { decideFinalStatus } from "./documents.review";
import { ingestEmailDocument } from "./email-documents.service";
import { processPhotoDocument } from "./photo-processing.service";

const EMAIL_MIME_TYPE = "message/rfc822";

export type ExtractTextResult = {
  characterCount: number;
  attachmentDocumentIds: string[];
};

function documentRunSubject(userId: string, documentId: string): AiRunSubject {
  return { userId, subjectType: EVIDENCE_SUBJECT.DOCUMENT, subjectId: documentId };
}

export async function failDocument(
  userId: string,
  documentId: string,
  message: string,
): Promise<void> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) return;

  const failed = await markDocumentFailed(userId, documentId, message);
  if (!failed || document.source !== DocumentSource.UPLOAD) return;

  await refundQuota({
    userId,
    metric: UsageMetric.DOCUMENTS,
    periodKey: LIFETIME_PERIOD_KEY,
    amount: 1,
  });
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

export async function verifyDocumentHash(
  userId: string,
  documentId: string,
): Promise<{ verified: true }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.hashVerifiedAt) return { verified: true };

  const actualSha256 = await computeObjectSha256(document.storageKey);

  if (actualSha256 !== document.sha256) {
    await failDocument(userId, documentId, "The file did not match its fingerprint.");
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
): Promise<ExtractTextResult> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.extractedText !== null) {
    return {
      characterCount: document.extractedText.length,
      attachmentDocumentIds: await findAttachmentDocumentIds(userId, documentId),
    };
  }

  if (document.kind === DocumentKind.PHOTO) {
    const photo = await processPhotoDocument(document, documentRunSubject(userId, documentId));
    return { characterCount: photo.characterCount, attachmentDocumentIds: [] };
  }

  const bytes = await downloadObject(document.storageKey);
  await assertContentMatchesDeclaredType(bytes, document.mimeType);

  if (document.mimeType === EMAIL_MIME_TYPE) return ingestEmailDocument(document, bytes);

  const { text, pageCount } = await extractContent(
    bytes,
    document.mimeType,
    documentRunSubject(userId, documentId),
  );
  await saveExtractedText(userId, documentId, { extractedText: text, pageCount });

  return { characterCount: text.length, attachmentDocumentIds: [] };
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

  const { fields, confidence, promptVersion } = await extractFields(
    document.kind,
    document.extractedText ?? "",
    documentRunSubject(userId, documentId),
  );
  await saveExtraction(userId, documentId, {
    kind: document.kind,
    promptVersion,
    confidence,
    fields,
  });

  return { extracted: true };
}

export async function chunkAndEmbedDocument(
  userId: string,
  documentId: string,
): Promise<{ chunkCount: number }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const text = document.extractedText;
  if (!text?.trim()) return { chunkCount: 0 };

  const chunks = await chunkDocument({
    kind: document.kind,
    filename: document.originalFilename,
    pageCount: document.pageCount,
    extractedText: text,
    extraction: document.extraction,
  });
  const vectors = await embedDocumentTexts(
    chunks.map((chunk) => chunk.content),
    documentRunSubject(userId, documentId),
  );
  const metadata = getEmbeddingMetadata();

  await insertChunks({
    userId,
    documentId,
    itemId: document.itemId,
    caseId: document.caseId,
    kind: document.kind,
    chunks: chunks.map((chunk, index) => ({ ...chunk, embedding: vectors[index], metadata })),
  });

  return { chunkCount: chunks.length };
}

export async function finalizeDocument(
  userId: string,
  documentId: string,
): Promise<{ status: DocumentStatus }> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  if (document.status !== DocumentStatus.PROCESSING) return { status: document.status };

  await autoLinkDocumentToItem(userId, documentId);

  const status = decideFinalStatus(document);
  await markDocumentFinal(userId, documentId, status);

  return { status };
}

export async function failDocumentProcessing(userId: string, documentId: string): Promise<void> {
  await failDocument(
    userId,
    documentId,
    "We could not process this document. You can try again.",
  );
}
