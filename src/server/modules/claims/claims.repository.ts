import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ClaimStatus, RevisionAuthor, type Eligibility } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

const ACTIVE_WORKFLOW_STATUSES = [ClaimStatus.DRAFTING, ClaimStatus.NEEDS_INPUT];

export function createClaim(data: Prisma.ClaimUncheckedCreateInput, db: DbClient = prisma) {
  return db.claim.create({ data });
}

export function findClaimForUser(userId: string, claimId: string, db: DbClient = prisma) {
  return db.claim.findFirst({ where: { id: claimId, userId } });
}

export async function markClaimFailed(
  userId: string,
  claimId: string,
  failureReason: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: { in: ACTIVE_WORKFLOW_STATUSES } },
    data: { status: ClaimStatus.FAILED, failureReason },
  });

  return count === 1;
}

type ClaimProgress = {
  status: ClaimStatus;
  eligibility: Eligibility;
  eligibilityReasoning: string;
  eligibilityFacts: Prisma.InputJsonValue;
  draftSubject?: string;
  draftBody?: string;
  finalBody?: string;
  approvedAt?: Date;
};


export async function saveClaimProgress(
  userId: string,
  claimId: string,
  progress: ClaimProgress,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: { in: ACTIVE_WORKFLOW_STATUSES } },
    data: progress,
  });

  return count === 1;
}

export async function moveClaimStatus(
  userId: string,
  claimId: string,
  from: ClaimStatus,
  to: ClaimStatus,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: from },
    data: { status: to },
  });

  return count === 1;
}

export async function appendRevision(
  claimId: string,
  subject: string,
  body: string,
  author: RevisionAuthor,
  db: DbClient = prisma,
): Promise<void> {
  const latest = await db.claimRevision.findFirst({
    where: { claimId },
    orderBy: { version: "desc" },
  });
  if (latest && latest.subject === subject && latest.body === body) return;

  await db.claimRevision.create({
    data: { claimId, version: (latest?.version ?? 0) + 1, subject, body, author },
  });
}

export function listRevisions(userId: string, claimId: string, db: DbClient = prisma) {
  return db.claimRevision.findMany({
    where: { claimId, claim: { userId } },
    orderBy: { version: "asc" },
  });
}

export async function saveDraftBody(
  userId: string,
  claimId: string,
  draftBody: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.claim.updateMany({ where: { id: claimId, userId }, data: { draftBody } });
}

export async function saveRecipientEmail(
  userId: string,
  claimId: string,
  recipientEmail: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.claim.updateMany({ where: { id: claimId, userId }, data: { recipientEmail } });
}

export async function saveLetterDocument(
  userId: string,
  claimId: string,
  letterDocumentId: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.claim.updateMany({ where: { id: claimId, userId }, data: { letterDocumentId } });
}

export async function markClaimSent(
  userId: string,
  claimId: string,
  resendMessageId: string | null,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: ClaimStatus.APPROVED },
    data: { status: ClaimStatus.SENT, sentAt: new Date(), resendMessageId, failureReason: null },
  });

  return count === 1;
}

export async function setClaimFailureReason(
  userId: string,
  claimId: string,
  failureReason: string,
  db: DbClient = prisma,
): Promise<void> {
  await db.claim.updateMany({
    where: { id: claimId, userId, status: ClaimStatus.APPROVED },
    data: { failureReason },
  });
}

export async function moveClaimToStatus(
  userId: string,
  claimId: string,
  from: ClaimStatus[],
  to: ClaimStatus,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: { in: from } },
    data: { status: to },
  });

  return count === 1;
}

export async function linkClaimDocuments(
  rows: { claimId: string; documentId: string; relevanceNote: string | null }[],
  db: DbClient = prisma,
): Promise<void> {
  if (rows.length === 0) return;
  await db.claimDocument.createMany({ data: rows, skipDuplicates: true });
}

export function listClaimDocuments(userId: string, claimId: string, db: DbClient = prisma) {
  return db.document.findMany({
    where: { userId, deletedAt: null, claimLinks: { some: { claimId } } },
    orderBy: { createdAt: "asc" },
    select: { id: true, kind: true, originalFilename: true, sizeBytes: true, storageKey: true },
  });
}

export function listClaimsForItem(userId: string, itemId: string, db: DbClient = prisma) {
  return db.claim.findMany({
    where: { userId, itemId },
    orderBy: { createdAt: "desc" },
    select: { id: true, type: true, status: true, createdAt: true },
  });
}
