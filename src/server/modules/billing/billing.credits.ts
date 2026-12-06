import "server-only";

import { CreditReason, CreditType, UsageMetric } from "@/generated/prisma/enums";
import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS, LIFETIME_PERIOD_KEY } from "@/lib/constants";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction, type DbClient } from "@/server/db/transaction";
import { QuotaError } from "@/server/errors";
import { countCasesForUser } from "@/server/modules/cases/cases.repository";

import {
  appendLedgerEntries,
  findClaimLedgerEntries,
  getCreditBalance,
  getUsageCount,
  lockUserCredits,
} from "./billing.repository";

export type ClaimAllowanceSource = "FREE" | "CREDIT";

const PACK_GRANTS = {
  [CreditType.CASE_SLOT]: 1,
  [CreditType.CLAIM]: 1,
  [CreditType.DOCUMENT_BONUS]: DISPUTE_PACK_BONUS.documents,
} as const;

export function packCreditEntries(userId: string, purchaseId: string) {
  return Object.entries(PACK_GRANTS).map(([creditType, delta]) => ({
    userId,
    purchaseId,
    creditType: creditType as CreditType,
    delta,
    reason: CreditReason.PURCHASE,
  }));
}

export async function revocationEntries(userId: string, purchaseId: string, db: DbClient) {
  const [caseBalance, claimBalance, bonusBalance, documentsUsed, casesUsed] = await Promise.all([
    getCreditBalance(userId, CreditType.CASE_SLOT, db),
    getCreditBalance(userId, CreditType.CLAIM, db),
    getCreditBalance(userId, CreditType.DOCUMENT_BONUS, db),
    getUsageCount(userId, UsageMetric.DOCUMENTS, LIFETIME_PERIOD_KEY, db),
    countCasesForUser(userId, db),
  ]);

  const bonusDocumentsInUse = Math.max(0, documentsUsed - FREE_PLAN_LIMITS.documents);
  const caseSlotsInUse = Math.max(0, casesUsed - FREE_PLAN_LIMITS.cases);
  const unused = {
    [CreditType.CASE_SLOT]: Math.min(
      PACK_GRANTS[CreditType.CASE_SLOT],
      Math.max(0, caseBalance - caseSlotsInUse),
    ),
    [CreditType.CLAIM]: Math.min(PACK_GRANTS[CreditType.CLAIM], Math.max(claimBalance, 0)),
    [CreditType.DOCUMENT_BONUS]: Math.min(
      PACK_GRANTS[CreditType.DOCUMENT_BONUS],
      Math.max(0, bonusBalance - bonusDocumentsInUse),
    ),
  };

  return Object.entries(unused)
    .filter(([, amount]) => amount > 0)
    .map(([creditType, amount]) => ({
      userId,
      purchaseId,
      creditType: creditType as CreditType,
      delta: -amount,
      reason: CreditReason.REFUND,
    }));
}

export async function reserveClaimAllowance(
  userId: string,
  claimId: string,
  db: DbClient,
): Promise<ClaimAllowanceSource> {
  const free = await consumeQuota({
    userId,
    metric: UsageMetric.CLAIM_DRAFTS,
    periodKey: LIFETIME_PERIOD_KEY,
    limit: FREE_PLAN_LIMITS.claimDrafts,
    db,
  });

  if (free.allowed) {
    await appendLedgerEntries(
      [{ userId, claimId, creditType: CreditType.CLAIM, delta: 0, reason: CreditReason.CLAIM_RESERVED }],
      db,
    );
    return "FREE";
  }

  await lockUserCredits(db, userId);
  const balance = await getCreditBalance(userId, CreditType.CLAIM, db);
  if (balance < 1) {
    throw new QuotaError("You have used your free claim. Buy a Dispute Pack to start another.");
  }

  await appendLedgerEntries(
    [{ userId, claimId, creditType: CreditType.CLAIM, delta: -1, reason: CreditReason.CLAIM_RESERVED }],
    db,
  );
  return "CREDIT";
}

export function refundClaimAllowance(userId: string, claimId: string): Promise<boolean> {
  return withTransaction(async (tx) => {
    await lockUserCredits(tx, userId);

    const entries = await findClaimLedgerEntries(claimId, tx);
    const reserved = entries.find((entry) => entry.reason === CreditReason.CLAIM_RESERVED);
    const alreadyRefunded = entries.some((entry) => entry.reason === CreditReason.CLAIM_REFUNDED);
    if (!reserved || alreadyRefunded) return false;

    const usedCredit = reserved.delta < 0;
    if (!usedCredit) {
      await refundQuota({
        userId,
        metric: UsageMetric.CLAIM_DRAFTS,
        periodKey: LIFETIME_PERIOD_KEY,
        db: tx,
      });
    }

    await appendLedgerEntries(
      [
        {
          userId,
          claimId,
          creditType: CreditType.CLAIM,
          delta: usedCredit ? 1 : 0,
          reason: CreditReason.CLAIM_REFUNDED,
        },
      ],
      tx,
    );

    return true;
  });
}
