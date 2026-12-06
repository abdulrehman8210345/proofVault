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

export async function appendAiRevision(
  claimId: string,
  subject: string,
  body: string,
  db: DbClient = prisma,
): Promise<void> {
  const latest = await db.claimRevision.findFirst({
    where: { claimId },
    orderBy: { version: "desc" },
  });
  if (latest && latest.subject === subject && latest.body === body) return;

  await db.claimRevision.create({
    data: { claimId, version: (latest?.version ?? 0) + 1, subject, body, author: RevisionAuthor.AI },
  });
}
