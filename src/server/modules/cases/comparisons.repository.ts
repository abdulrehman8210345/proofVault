import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  ComparisonStatus,
  DocumentKind,
  DocumentStatus,
  type FindingDecision,
} from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

const ACTIVE_STATUSES = [ComparisonStatus.PENDING, ComparisonStatus.RUNNING];

export async function createComparisons(
  rows: Prisma.PhotoComparisonUncheckedCreateInput[],
  db: DbClient = prisma,
) {
  await db.photoComparison.createMany({ data: rows });
}

export function listReadyRoomPhotos(caseId: string, db: DbClient = prisma) {
  return db.document.findMany({
    where: {
      caseId,
      kind: DocumentKind.PHOTO,
      status: DocumentStatus.READY,
      deletedAt: null,
      roomId: { not: null },
      movePhase: { not: null },
    },
    orderBy: [{ capturedAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    select: { id: true, roomId: true, movePhase: true },
  });
}

export async function countActiveComparisons(roomIds: string[], db: DbClient = prisma) {
  return db.photoComparison.count({
    where: { roomId: { in: roomIds }, status: { in: ACTIVE_STATUSES } },
  });
}

export function findComparisonsForUser(userId: string, ids: string[], db: DbClient = prisma) {
  return db.photoComparison.findMany({
    where: { id: { in: ids }, userId },
    include: { room: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function markComparisonRunning(id: string, db: DbClient = prisma): Promise<boolean> {
  const { count } = await db.photoComparison.updateMany({
    where: { id, status: ComparisonStatus.PENDING },
    data: { status: ComparisonStatus.RUNNING },
  });

  return count === 1;
}

export async function markComparisonFailed(
  id: string,
  reason: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.photoComparison.updateMany({
    where: { id, status: { in: ACTIVE_STATUSES } },
    data: { status: ComparisonStatus.FAILED, summary: reason },
  });

  return count === 1;
}

export async function completeComparison(
  id: string,
  result: { summary: string; modelName: string | null },
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.photoComparison.updateMany({
    where: { id, status: ComparisonStatus.RUNNING },
    data: {
      status: ComparisonStatus.COMPLETED,
      summary: result.summary,
      modelName: result.modelName,
      completedAt: new Date(),
    },
  });

  return count === 1;
}

export async function replaceFindings(
  comparisonId: string,
  findings: Omit<Prisma.ComparisonFindingUncheckedCreateInput, "comparisonId">[],
  db: DbClient = prisma,
): Promise<void> {
  await db.comparisonFinding.deleteMany({ where: { comparisonId } });
  if (findings.length === 0) return;

  await db.comparisonFinding.createMany({
    data: findings.map((finding) => ({ ...finding, comparisonId })),
  });
}

export async function listComparisonStatuses(
  comparisonIds: string[],
  db: DbClient = prisma,
) {
  const rows = await db.photoComparison.findMany({
    where: { id: { in: comparisonIds } },
    select: { roomId: true, status: true },
  });

  return rows;
}

export function listCaseComparisons(userId: string, caseId: string, db: DbClient = prisma) {
  return db.photoComparison.findMany({
    where: { userId, caseId },
    orderBy: [{ createdAt: "asc" }],
    include: {
      room: { select: { id: true, name: true } },
      findings: { orderBy: [{ severity: "desc" }, { confidence: "desc" }] },
    },
  });
}

export function findFindingForUser(userId: string, findingId: string, db: DbClient = prisma) {
  return db.comparisonFinding.findFirst({
    where: { id: findingId, comparison: { userId } },
    include: { comparison: { select: { id: true, caseId: true, roomId: true } } },
  });
}

export async function updateFindingDecision(
  findingId: string,
  decision: FindingDecision,
  note: string | null,
  db: DbClient = prisma,
) {
  return db.comparisonFinding.update({
    where: { id: findingId },
    data: { decision, userNote: note, decidedAt: new Date() },
  });
}

export function countPendingFindings(caseId: string, db: DbClient = prisma) {
  return db.comparisonFinding.count({
    where: { decision: "PENDING", comparison: { caseId, status: ComparisonStatus.COMPLETED } },
  });
}

export function listComparisonsForEvidence(userId: string, caseId: string, db: DbClient = prisma) {
  return db.photoComparison.findMany({
    where: { userId, caseId, status: ComparisonStatus.COMPLETED },
    orderBy: { createdAt: "asc" },
    include: {
      room: { select: { name: true } },
      moveInDocument: { select: { id: true, capturedAt: true } },
      moveOutDocument: { select: { id: true, capturedAt: true } },
      findings: { where: { decision: "CONFIRMED" }, orderBy: { confidence: "desc" } },
    },
  });
}

export function countConfirmedFindings(caseId: string, db: DbClient = prisma) {
  return db.comparisonFinding.count({
    where: { decision: "CONFIRMED", comparison: { caseId, status: ComparisonStatus.COMPLETED } },
  });
}
