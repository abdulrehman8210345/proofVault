import "server-only";

import { CreditType } from "@/generated/prisma/enums";
import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS } from "@/lib/constants";

import { getCreditBalance } from "./billing.repository";

export async function getDocumentLimit(userId: string): Promise<number> {
  const bonusDocuments = await getCreditBalance(userId, CreditType.DOCUMENT_BONUS);
  return FREE_PLAN_LIMITS.documents + Math.max(bonusDocuments, 0);
}

export async function getAiQuestionLimit(userId: string): Promise<number> {
  const bonusDocuments = await getCreditBalance(userId, CreditType.DOCUMENT_BONUS);
  return bonusDocuments > 0 ? DISPUTE_PACK_BONUS.aiQuestionsPerDay : FREE_PLAN_LIMITS.aiQuestionsPerDay;
}
