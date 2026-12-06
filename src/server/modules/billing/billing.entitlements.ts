import "server-only";

import { CreditType, UsageMetric } from "@/generated/prisma/enums";
import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS, LIFETIME_PERIOD_KEY } from "@/lib/constants";

import { getCreditBalance, getUsageCount, hasPaidDisputePack } from "./billing.repository";

export type Entitlements = {
  plan: "FREE" | "DISPUTE_PACK";
  documents: { used: number; limit: number };
  aiQuestions: { usedToday: number; limit: number };
  claimDrafts: { freeUsed: number; freeLimit: number; credits: number };
  caseSlots: { freeLimit: number; credits: number };
};

export function currentDayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export async function getDocumentLimit(userId: string): Promise<number> {
  const bonusDocuments = await getCreditBalance(userId, CreditType.DOCUMENT_BONUS);
  return FREE_PLAN_LIMITS.documents + Math.max(bonusDocuments, 0);
}

export async function getAiQuestionLimit(userId: string): Promise<number> {
  return (await hasPaidDisputePack(userId))
    ? DISPUTE_PACK_BONUS.aiQuestionsPerDay
    : FREE_PLAN_LIMITS.aiQuestionsPerDay;
}

export async function getEntitlements(userId: string): Promise<Entitlements> {
  const [hasPack, documentLimit, aiLimit, documentsUsed, questionsToday, draftsUsed, claimCredits, caseCredits] =
    await Promise.all([
      hasPaidDisputePack(userId),
      getDocumentLimit(userId),
      getAiQuestionLimit(userId),
      getUsageCount(userId, UsageMetric.DOCUMENTS, LIFETIME_PERIOD_KEY),
      getUsageCount(userId, UsageMetric.AI_QUESTIONS, currentDayKey()),
      getUsageCount(userId, UsageMetric.CLAIM_DRAFTS, LIFETIME_PERIOD_KEY),
      getCreditBalance(userId, CreditType.CLAIM),
      getCreditBalance(userId, CreditType.CASE_SLOT),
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
    caseSlots: { freeLimit: FREE_PLAN_LIMITS.cases, credits: Math.max(caseCredits, 0) },
  };
}
