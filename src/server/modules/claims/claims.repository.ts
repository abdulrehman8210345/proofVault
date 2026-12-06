import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ClaimStatus, type Eligibility } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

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
    where: { id: claimId, userId, status: { in: [ClaimStatus.DRAFTING, ClaimStatus.NEEDS_INPUT] } },
    data: { status: ClaimStatus.FAILED, failureReason },
  });

  return count === 1;
}

type ClaimAssessment = {
  eligibility: Eligibility;
  eligibilityReasoning: string;
  eligibilityFacts: Prisma.InputJsonValue;
  status: ClaimStatus;
};

export async function saveClaimAssessment(
  userId: string,
  claimId: string,
  assessment: ClaimAssessment,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.claim.updateMany({
    where: { id: claimId, userId, status: ClaimStatus.DRAFTING },
    data: assessment,
  });

  return count === 1;
}
