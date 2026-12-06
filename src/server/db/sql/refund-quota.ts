import "server-only";

import type { UsageMetric } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

type RefundQuotaParams = {
  userId: string;
  metric: UsageMetric;
  periodKey: string;
  amount?: number;
  db?: DbClient;
};

export async function refundQuota({
  userId,
  metric,
  periodKey,
  amount = 1,
  db = prisma,
}: RefundQuotaParams): Promise<void> {
  await db.$executeRaw`
    UPDATE "usage_counters"
    SET "count" = GREATEST("count" - ${amount}, 0), "updated_at" = now()
    WHERE "user_id" = ${userId}
      AND "metric" = ${metric}::"UsageMetric"
      AND "period_key" = ${periodKey}
  `;
}
