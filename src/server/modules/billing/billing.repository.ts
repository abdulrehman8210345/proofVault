import "server-only";

import type { CreditType } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

export async function getCreditBalance(userId: string, creditType: CreditType): Promise<number> {
  const { _sum } = await prisma.creditLedger.aggregate({
    where: { userId, creditType },
    _sum: { delta: true },
  });

  return _sum.delta ?? 0;
}
