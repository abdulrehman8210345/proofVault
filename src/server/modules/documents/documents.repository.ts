import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  ClaimStatus,
  DocumentKind,
  DocumentSource,
  DocumentStatus,
  type MovePhase,
} from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export type NewPendingDocument = Omit<Prisma.DocumentCreateManyInput, "status">;

export async function createPendingDocuments(
  documents: NewPendingDocument[],
  db: DbClient = prisma,
): Promise<void> {
  await db.document.createMany({
    data: documents.map((document) => ({
      ...document,
      status: DocumentStatus.PENDING_UPLOAD,
    })),
  });
}

export function findExistingDocumentsBySha256(
  userId: string,
  hashes: string[],
  db: DbClient = prisma,
) {
  return db.document.findMany({
    where: {
      userId,
      sha256: { in: hashes },
      deletedAt: null,
      status: { notIn: [DocumentStatus.PENDING_UPLOAD, DocumentStatus.FAILED] },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, sha256: true },
  });
}

export type NewAttachmentDocument = Omit<Prisma.DocumentCreateManyInput, "status" | "source">;

export async function createAttachmentDocuments(
  documents: NewAttachmentDocument[],
  db: DbClient = prisma,
): Promise<void> {
  await db.document.createMany({
    data: documents.map((document) => ({
      ...document,
      source: DocumentSource.EMAIL,
      status: DocumentStatus.UPLOADED,
    })),
  });
}

export async function findAttachmentDocumentIds(
  userId: string,
  parentDocumentId: string,
): Promise<string[]> {
  const attachments = await prisma.document.findMany({
    where: { userId, parentDocumentId, deletedAt: null },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  return attachments.map((attachment) => attachment.id);
}

export function findDocumentForUser(userId: string, documentId: string) {
  return prisma.document.findFirst({
    where: { id: documentId, userId, deletedAt: null },
  });
}

export function listDocumentsForScope(
  userId: string,
  scope: { itemId?: string | null; caseId?: string | null },
  db: DbClient = prisma,
) {
  return db.document.findMany({
    where: {
      userId,
      deletedAt: null,
      status: { in: [DocumentStatus.READY, DocumentStatus.NEEDS_REVIEW] },
      OR: [
        ...(scope.itemId ? [{ itemId: scope.itemId }] : []),
        ...(scope.caseId ? [{ caseId: scope.caseId }] : []),
      ],
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, kind: true, originalFilename: true, sizeBytes: true, storageKey: true },
  });
}

export function createSystemDocument(data: Prisma.DocumentUncheckedCreateInput, db: DbClient = prisma) {
  return db.document.create({ data });
}

export async function assignDocumentToRoom(
  userId: string,
  documentId: string,
  assignment: { caseId: string; roomId: string; movePhase: MovePhase },
  db: DbClient = prisma,
): Promise<void> {
  await db.document.updateMany({ where: { id: documentId, userId }, data: assignment });
}

export function updateDocumentLinks(
  userId: string,
  documentId: string,
  links: {
    kind: DocumentKind;
    itemId: string | null;
    caseId: string | null;
    roomId: string | null;
    movePhase: MovePhase | null;
  },
  db: DbClient = prisma,
) {
  return db.document.update({ where: { id: documentId, userId }, data: links });
}

export async function markDocumentUploaded(userId: string, documentId: string): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: { id: documentId, userId, status: DocumentStatus.PENDING_UPLOAD },
    data: { status: DocumentStatus.UPLOADED },
  });

  return count === 1;
}

export async function markDocumentProcessing(userId: string, documentId: string): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: { id: documentId, userId, status: DocumentStatus.UPLOADED },
    data: { status: DocumentStatus.PROCESSING },
  });

  return count === 1;
}

export async function markHashVerified(
  userId: string,
  documentId: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.document.updateMany({
    where: { id: documentId, userId, hashVerifiedAt: null },
    data: { hashVerifiedAt: new Date() },
  });

  return count === 1;
}

export async function attachDocumentToItem(
  userId: string,
  documentId: string,
  itemId: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.document.updateMany({
    where: { id: documentId, userId },
    data: { itemId },
  });
}

export async function saveExtractedText(
  userId: string,
  documentId: string,
  content: { extractedText: string; pageCount: number | null },
): Promise<void> {
  await prisma.document.updateMany({
    where: { id: documentId, userId },
    data: content,
  });
}

export async function savePhotoProcessing(
  userId: string,
  documentId: string,
  result: { capturedAt: Date | null; thumbnailKey: string; description: string },
): Promise<void> {
  await prisma.document.updateMany({
    where: { id: documentId, userId },
    data: {
      capturedAt: result.capturedAt,
      thumbnailKey: result.thumbnailKey,
      extractedText: result.description,
    },
  });
}

export async function saveClassification(
  userId: string,
  documentId: string,
  classification: { kind: DocumentKind; confidence: number },
): Promise<void> {
  await prisma.document.updateMany({
    where: { id: documentId, userId },
    data: { kind: classification.kind, classificationConfidence: classification.confidence },
  });
}

export async function saveExtraction(
  userId: string,
  documentId: string,
  extraction: Prisma.InputJsonValue,
): Promise<void> {
  await prisma.document.updateMany({
    where: { id: documentId, userId },
    data: { extraction },
  });
}

export async function markDocumentFailed(
  userId: string,
  documentId: string,
  errorMessage: string,
): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: {
      id: documentId,
      userId,
      status: { notIn: [DocumentStatus.FAILED, DocumentStatus.DELETED] },
    },
    data: { status: DocumentStatus.FAILED, errorMessage },
  });

  return count === 1;
}

export async function markDocumentFinal(
  userId: string,
  documentId: string,
  status: typeof DocumentStatus.READY | typeof DocumentStatus.NEEDS_REVIEW,
): Promise<boolean> {
  const { count } = await prisma.document.updateMany({
    where: { id: documentId, userId, status: DocumentStatus.PROCESSING },
    data: { status },
  });

  return count === 1;
}

export async function itemBelongsToUser(userId: string, itemId: string): Promise<boolean> {
  return (await prisma.item.count({ where: { id: itemId, userId } })) > 0;
}

export async function caseBelongsToUser(userId: string, caseId: string): Promise<boolean> {
  return (await prisma.case.count({ where: { id: caseId, userId } })) > 0;
}

export async function roomBelongsToUser(userId: string, roomId: string): Promise<boolean> {
  return (await prisma.room.count({ where: { id: roomId, case: { userId } } })) > 0;
}

export async function markDocumentDeleted(
  userId: string,
  documentId: string,
  fromStatuses: DocumentStatus[],
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.document.updateMany({
    where: { id: documentId, userId, deletedAt: null, status: { in: fromStatuses } },
    data: { status: DocumentStatus.DELETED, deletedAt: new Date() },
  });

  return count === 1;
}

export async function removeDocumentDerivedData(
  userId: string,
  documentId: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.chunk.deleteMany({ where: { userId, documentId } });
  await db.item.updateMany({
    where: { userId, primaryDocumentId: documentId },
    data: { primaryDocumentId: null },
  });
}

export function isDocumentPartOfSentClaim(userId: string, documentId: string) {
  return prisma.claim.findFirst({
    where: {
      userId,
      status: { in: [ClaimStatus.APPROVED, ClaimStatus.SENT] },
      OR: [{ letterDocumentId: documentId }, { documents: { some: { documentId } } }],
    },
    select: { id: true },
  });
}

export async function markFailedDocumentForRetry(
  userId: string,
  documentId: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.document.updateMany({
    where: { id: documentId, userId, deletedAt: null, status: DocumentStatus.FAILED },
    data: { status: DocumentStatus.UPLOADED, errorMessage: null },
  });

  return count === 1;
}

export function findAbandonedUploads(olderThan: Date, limit: number) {
  return prisma.document.findMany({
    where: { status: DocumentStatus.PENDING_UPLOAD, createdAt: { lt: olderThan }, deletedAt: null },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true, userId: true, storageKey: true, source: true, sha256: true },
  });
}

const documentListSelect = {
  id: true,
  kind: true,
  source: true,
  status: true,
  originalFilename: true,
  mimeType: true,
  sizeBytes: true,
  thumbnailKey: true,
  errorMessage: true,
  createdAt: true,
  item: { select: { id: true, name: true } },
} satisfies Prisma.DocumentSelect;

export function listDocumentsForUser(params: {
  userId: string;
  status?: DocumentStatus;
  kind?: DocumentKind;
  itemId?: string;
  caseId?: string;
  search?: string;
  limit: number;
  cursor?: string;
}) {
  const { userId, status, kind, itemId, caseId, search, limit, cursor } = params;

  return prisma.document.findMany({
    where: {
      userId,
      deletedAt: null,
      parentDocumentId: null,
      status: status ?? { not: DocumentStatus.DELETED },
      ...(kind ? { kind } : {}),
      ...(itemId ? { itemId } : {}),
      ...(caseId ? { caseId } : {}),
      ...(search ? { originalFilename: { contains: search, mode: "insensitive" } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: documentListSelect,
  });
}

export function findDocumentDetailForUser(userId: string, documentId: string) {
  return prisma.document.findFirst({
    where: { id: documentId, userId, deletedAt: null },
    select: {
      ...documentListSelect,
      sha256: true,
      hashVerifiedAt: true,
      pageCount: true,
      capturedAt: true,
      extractedText: true,
      extraction: true,
      classificationConfidence: true,
      parentDocumentId: true,
      updatedAt: true,
      item: {
        select: {
          id: true,
          name: true,
          brand: true,
          model: true,
          serialNumber: true,
          merchant: true,
          purchaseDate: true,
          priceMinor: true,
          currency: true,
          warrantyMonths: true,
          warrantyEndsAt: true,
          returnWindowDays: true,
          returnDeadline: true,
          notes: true,
          needsReview: true,
          fieldsConfidence: true,
        },
      },
    },
  });
}

export function listAttachmentSummaries(userId: string, parentDocumentId: string) {
  return prisma.document.findMany({
    where: { userId, parentDocumentId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: documentListSelect,
  });
}

export async function stampHashVerified(userId: string, documentId: string): Promise<void> {
  await prisma.document.updateMany({
    where: { id: documentId, userId },
    data: { hashVerifiedAt: new Date() },
  });
}

export async function markItemDocumentsReviewed(
  userId: string,
  itemId: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.document.updateMany({
    where: { userId, itemId, deletedAt: null, status: DocumentStatus.NEEDS_REVIEW },
    data: { status: DocumentStatus.READY },
  });
}
