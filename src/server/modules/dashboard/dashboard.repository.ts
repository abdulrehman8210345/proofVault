import "server-only";

import { ClaimStatus, DocumentStatus, ItemStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

const OPEN_CLAIM_STATUSES = [
  ClaimStatus.DRAFTING,
  ClaimStatus.NEEDS_INPUT,
  ClaimStatus.AWAITING_APPROVAL,
  ClaimStatus.APPROVED,
];

const VISIBLE_DOCUMENT_WHERE = {
  deletedAt: null,
  status: { notIn: [DocumentStatus.PENDING_UPLOAD, DocumentStatus.DELETED] },
};

export function countActiveItems(userId: string): Promise<number> {
  return prisma.item.count({ where: { userId, status: ItemStatus.ACTIVE } });
}

export function listItemsWithDeadlines(userId: string, from: Date, to: Date) {
  const range = { gte: from, lte: to };

  return prisma.item.findMany({
    where: {
      userId,
      status: ItemStatus.ACTIVE,
      OR: [{ warrantyEndsAt: range }, { returnDeadline: range }],
    },
    select: { id: true, name: true, merchant: true, warrantyEndsAt: true, returnDeadline: true },
    take: 100,
  });
}

export function countVisibleDocuments(userId: string): Promise<number> {
  return prisma.document.count({ where: { userId, ...VISIBLE_DOCUMENT_WHERE } });
}

export function countDocumentsWithStatus(userId: string, status: DocumentStatus): Promise<number> {
  return prisma.document.count({ where: { userId, deletedAt: null, status } });
}

export function listRecentDocuments(userId: string, limit: number) {
  return prisma.document.findMany({
    where: { userId, ...VISIBLE_DOCUMENT_WHERE },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      originalFilename: true,
      kind: true,
      status: true,
      sizeBytes: true,
      createdAt: true,
      item: { select: { id: true, name: true } },
    },
  });
}

export function countOpenClaims(userId: string): Promise<number> {
  return prisma.claim.count({ where: { userId, status: { in: OPEN_CLAIM_STATUSES } } });
}

export function countClaimsWaitingOnUser(userId: string): Promise<number> {
  return prisma.claim.count({
    where: { userId, status: { in: [ClaimStatus.NEEDS_INPUT, ClaimStatus.AWAITING_APPROVAL] } },
  });
}

export function listOpenClaims(userId: string, limit: number) {
  return prisma.claim.findMany({
    where: { userId, status: { in: OPEN_CLAIM_STATUSES } },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: {
      id: true,
      type: true,
      status: true,
      updatedAt: true,
      item: { select: { name: true } },
      case: { select: { title: true } },
    },
  });
}
