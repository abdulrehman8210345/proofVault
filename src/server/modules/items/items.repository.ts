import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ItemStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

const MAX_MATCH_CANDIDATES = 20;

export function createItem(data: Prisma.ItemUncheckedCreateInput, db: DbClient = prisma) {
  return db.item.create({ data });
}

export function findItemForUser(userId: string, itemId: string, db: DbClient = prisma) {
  return db.item.findFirst({ where: { id: itemId, userId } });
}

export async function findItemIdsByPrimaryDocument(
  userId: string,
  primaryDocumentId: string,
  db: DbClient = prisma,
): Promise<string[]> {
  const items = await db.item.findMany({
    where: { userId, primaryDocumentId },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  return items.map((item) => item.id);
}

export function findItemsForUser(userId: string, itemIds: string[], db: DbClient = prisma) {
  return db.item.findMany({ where: { userId, id: { in: itemIds } } });
}

export function findActiveItemsForUser(userId: string, db: DbClient = prisma) {
  return db.item.findMany({ where: { userId, status: ItemStatus.ACTIVE } });
}

type MatchCriteria = {
  userId: string;
  merchant: string;
  purchaseDateFrom: Date;
  purchaseDateTo: Date;
};

export function findMatchCandidates(
  { userId, merchant, purchaseDateFrom, purchaseDateTo }: MatchCriteria,
  db: DbClient = prisma,
) {
  return db.item.findMany({
    where: {
      userId,
      status: { not: ItemStatus.ARCHIVED },
      merchant: { equals: merchant, mode: "insensitive" },
      purchaseDate: { gte: purchaseDateFrom, lte: purchaseDateTo },
    },
    orderBy: { createdAt: "asc" },
    take: MAX_MATCH_CANDIDATES,
  });
}

export function updateItemFields(
  userId: string,
  itemId: string,
  data: Prisma.ItemUncheckedUpdateInput,
  db: DbClient = prisma,
) {
  return db.item.update({ where: { id: itemId, userId }, data });
}

type ListItemsCriteria = {
  userId: string;
  status?: ItemStatus;
  search?: string;
  expiringFrom?: Date;
  expiringTo?: Date;
  limit: number;
  cursor?: string;
};

export function listItemsForUser(
  { userId, status, search, expiringFrom, expiringTo, limit, cursor }: ListItemsCriteria,
  db: DbClient = prisma,
) {
  const expiringRange = expiringFrom && expiringTo ? { gte: expiringFrom, lte: expiringTo } : null;

  return db.item.findMany({
    where: {
      userId,
      status: status ?? { not: ItemStatus.ARCHIVED },
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { brand: { contains: search, mode: "insensitive" } },
              { model: { contains: search, mode: "insensitive" } },
              { merchant: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(expiringRange
        ? { AND: [{ OR: [{ warrantyEndsAt: expiringRange }, { returnDeadline: expiringRange }] }] }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
}

const ITEM_DOCUMENT_SELECT = {
  id: true,
  kind: true,
  status: true,
  originalFilename: true,
  mimeType: true,
  sizeBytes: true,
  sha256: true,
  hashVerifiedAt: true,
  createdAt: true,
} as const;

export function findItemWithDocuments(userId: string, itemId: string, db: DbClient = prisma) {
  return db.item.findFirst({
    where: { id: itemId, userId },
    include: {
      documents: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: ITEM_DOCUMENT_SELECT,
      },
      primaryDocument: { select: { ...ITEM_DOCUMENT_SELECT, deletedAt: true } },
    },
  });
}

export function listActiveItemsForUser(userId: string, limit: number, db: DbClient = prisma) {
  return db.item.findMany({
    where: { userId, status: ItemStatus.ACTIVE },
    orderBy: [{ warrantyEndsAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    take: limit,
    select: { id: true, name: true },
  });
}
