import "server-only";

import { CreditType, UsageMetric } from "@/generated/prisma/enums";
import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS, LIFETIME_PERIOD_KEY } from "@/lib/constants";

import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";
import { countCasesForUser } from "@/server/modules/cases/cases.repository";

import { getCreditBalance, getUsageCount, hasPaidDisputePack } from "./billing.repository";

export type Entitlements = {
  plan: "FREE" | "DISPUTE_PACK";
  documents: { used: number; limit: number };
  aiQuestions: { usedToday: number; limit: number };
  claimDrafts: { freeUsed: number; freeLimit: number; credits: number };
  cases: { used: number; limit: number };
  comparisons: { roomsUsed: number; roomsLimit: number | null };
};

export function currentDayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export async function getDocumentLimit(userId: string): Promise<number> {
  const bonusDocuments = await getCreditBalance(userId, CreditType.DOCUMENT_BONUS);
  return FREE_PLAN_LIMITS.documents + Math.max(bonusDocuments, 0);
}

export async function getCaseLimit(userId: string, db: DbClient = prisma): Promise<number> {
  const credits = await getCreditBalance(userId, CreditType.CASE_SLOT, db);
  return FREE_PLAN_LIMITS.cases + Math.max(credits, 0);
}

export async function getAiQuestionLimit(userId: string): Promise<number> {
  return (await hasPaidDisputePack(userId))
    ? DISPUTE_PACK_BONUS.aiQuestionsPerDay
    : FREE_PLAN_LIMITS.aiQuestionsPerDay;
}

export async function getEntitlements(userId: string): Promise<Entitlements> {
  const [hasPack, documentLimit, aiLimit, documentsUsed, questionsToday, draftsUsed, claimCredits, casesUsed, caseLimit, roomsCompared] =
    await Promise.all([
      hasPaidDisputePack(userId),
      getDocumentLimit(userId),
      getAiQuestionLimit(userId),
      getUsageCount(userId, UsageMetric.DOCUMENTS, LIFETIME_PERIOD_KEY),
      getUsageCount(userId, UsageMetric.AI_QUESTIONS, currentDayKey()),
      getUsageCount(userId, UsageMetric.CLAIM_DRAFTS, LIFETIME_PERIOD_KEY),
      getCreditBalance(userId, CreditType.CLAIM),
      countCasesForUser(userId),
      getCaseLimit(userId),
      getUsageCount(userId, UsageMetric.COMPARISONS, LIFETIME_PERIOD_KEY),
    ]);

  return {
    plan: hasPack ? "DISPUTE_PACK" : "FREE",
    documents: { used: documentsUsed, limit: documentLimit },
    aiQuestions: { usedToday: questionsToday, limit: aiLimit },
    claimDrafts: {
      freeUsed: Math.min(draftsUsed, FREE_PLAN_LIMITS.claimDrafts),
      freeLimit: FREE_PLAN_LIMITS.claimDrafts,
      credits: Math.max(claimCredits, 0),
    },
    cases: { used: casesUsed, limit: caseLimit },
    comparisons: {
      roomsUsed: roomsCompared,
      roomsLimit: hasPack ? null : FREE_PLAN_LIMITS.comparisonRooms,
    },
  };
}
