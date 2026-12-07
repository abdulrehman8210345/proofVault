import "server-only";

import { createHash, randomUUID } from "node:crypto";

import type { Document } from "@/generated/prisma/client";
import { DocumentKind, EvidenceEventType } from "@/generated/prisma/enums";
import { withTransaction } from "@/server/db/transaction";
import { putObject } from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import {
  createAttachmentDocuments,
  findAttachmentDocumentIds,
  saveExtractedText,
} from "./documents.repository";
import { parseEml, type EmlAttachment } from "./eml-parser";

export type EmailIngestResult = {
  characterCount: number;
  attachmentDocumentIds: string[];
};

async function saveAttachments(parent: Document, attachments: EmlAttachment[]): Promise<string[]> {
  const stored = attachments.map((attachment) => {
    const documentId = randomUUID();

    return {
      documentId,
      attachment,
      storageKey: buildStorageKey({
        userId: parent.userId,
        documentId,
        filename: attachment.filename,
      }),
      sha256: createHash("sha256").update(attachment.content).digest("hex"),
    };
  });

  await Promise.all(
    stored.map(({ storageKey, attachment }) =>
      putObject({ key: storageKey, body: attachment.content, contentType: attachment.mimeType }),
    ),
  );

  await withTransaction(async (tx) => {
    await createAttachmentDocuments(
      stored.map(({ documentId, attachment, storageKey, sha256 }) => ({
        id: documentId,
        userId: parent.userId,
        itemId: parent.itemId,
        caseId: parent.caseId,
        roomId: parent.roomId,
        parentDocumentId: parent.id,
        inboundEmailId: parent.inboundEmailId,
        kind: DocumentKind.OTHER,
        originalFilename: attachment.filename,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.content.length,
        storageKey,
        sha256,
      })),
      tx,
    );

    for (const { documentId, attachment, sha256 } of stored) {
      await appendEvent(
        {
          userId: parent.userId,
          type: EvidenceEventType.DOCUMENT_UPLOADED,
          subjectType: EVIDENCE_SUBJECT.DOCUMENT,
          subjectId: documentId,
          payload: {
            documentId,
            sha256,
            sizeBytes: attachment.content.length,
            mimeType: attachment.mimeType,
            parentDocumentId: parent.id,
          },
        },
        tx,
      );
    }
  });

  return stored.map(({ documentId }) => documentId);
}

export async function ingestEmailDocument(
  parent: Document,
  bytes: Uint8Array,
): Promise<EmailIngestResult> {
  const { text, attachments } = await parseEml(bytes);

  const existingIds = await findAttachmentDocumentIds(parent.userId, parent.id);
  const attachmentDocumentIds =
    existingIds.length > 0 ? existingIds : await saveAttachments(parent, attachments);

  await saveExtractedText(parent.userId, parent.id, { extractedText: text, pageCount: null });

  return { characterCount: text.length, attachmentDocumentIds };
}
