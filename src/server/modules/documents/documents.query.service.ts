import "server-only";

import { EvidenceEventType } from "@/generated/prisma/enums";
import { listDocumentsQuerySchema, type ListDocumentsQuery } from "@/lib/validators/document.schema";
import { computeObjectSha256 } from "@/server/integrations/storage";
import { NotFoundError } from "@/server/errors";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { enforceRateLimit } from "@/server/security/rate-limit";

import {
  findDocumentDetailForUser,
  findDocumentForUser,
  listAttachmentSummaries,
  listDocumentsForUser,
  stampHashVerified,
} from "./documents.repository";

export async function listDocuments(userId: string, input: Partial<ListDocumentsQuery>) {
  const query = listDocumentsQuerySchema.parse(input);
  const rows = await listDocumentsForUser({ userId, ...query });

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;

  return {
    documents: page.map(({ thumbnailKey, ...document }) => ({
      ...document,
      hasThumbnail: Boolean(thumbnailKey),
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export async function getDocumentDetail(userId: string, documentId: string) {
  const document = await findDocumentDetailForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const { thumbnailKey, ...rest } = document;
  const attachments = await listAttachmentSummaries(userId, documentId);

  return {
    ...rest,
    hasThumbnail: Boolean(thumbnailKey),
    attachments: attachments.map(({ thumbnailKey: key, ...attachment }) => ({
      ...attachment,
      hasThumbnail: Boolean(key),
    })),
  };
}

export async function verifyDocumentFile(userId: string, documentId: string) {
  await enforceRateLimit(userId, "MUTATION");

  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const actualSha256 = await computeObjectSha256(document.storageKey);
  const matches = actualSha256 === document.sha256;
  const checkedAt = new Date();

  if (matches) {
    await stampHashVerified(userId, documentId);
    await appendEvent({
      userId,
      type: EvidenceEventType.DOCUMENT_VERIFIED,
      subjectType: EVIDENCE_SUBJECT.DOCUMENT,
      subjectId: documentId,
      payload: { documentId, sha256: actualSha256, trigger: "manual" },
    });
  }

  return {
    matches,
    storedSha256: document.sha256,
    actualSha256,
    checkedAt: checkedAt.toISOString(),
  };
}
