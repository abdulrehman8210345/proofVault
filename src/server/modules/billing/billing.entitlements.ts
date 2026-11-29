import "server-only";

import { CreditType } from "@/generated/prisma/enums";
import { FREE_PLAN_LIMITS } from "@/lib/constants";

import { getCreditBalance } from "./billing.repository";

export async function getDocumentLimit(userId: string): Promise<number> {
  const bonusDocuments = await getCreditBalance(userId, CreditType.DOCUMENT_BONUS);
  return FREE_PLAN_LIMITS.documents + Math.max(bonusDocuments, 0);
}
