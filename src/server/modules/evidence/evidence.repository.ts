import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { EvidenceEventType } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export async function lockUserChain(db: DbClient, userId: string): Promise<void> {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
}

export function findLastEvent(db: DbClient, userId: string) {
  return db.evidenceEvent.findFirst({
    where: { userId },
    orderBy: { seq: "desc" },
    select: { seq: true, eventHash: true },
  });
}

export function listEventsAfterSeq(userId: string, afterSeq: number, limit: number) {
  return prisma.evidenceEvent.findMany({
    where: { userId, seq: { gt: afterSeq } },
    orderBy: { seq: "asc" },
    take: limit,
  });
}

type ListEventsParams = {
  userId: string;
  limit: number;
  beforeSeq?: number;
  type?: EvidenceEventType;
};

export function listEventsNewestFirst({ userId, limit, beforeSeq, type }: ListEventsParams) {
  return prisma.evidenceEvent.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
      ...(beforeSeq ? { seq: { lt: beforeSeq } } : {}),
    },
    orderBy: { seq: "desc" },
    take: limit,
    select: {
      id: true,
      seq: true,
      type: true,
      subjectType: true,
      subjectId: true,
      payload: true,
      eventHash: true,
      occurredAt: true,
    },
  });
}

export function insertEvent(db: DbClient, data: Prisma.EvidenceEventUncheckedCreateInput) {
  return db.evidenceEvent.create({ data });
}
