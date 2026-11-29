import "server-only";

import type { UsageMetric } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

type RefundQuotaParams = {
  userId: string;
  metric: UsageMetric;
  periodKey: string;
  amount?: number;
};

export async function refundQuota({
  userId,
  metric,
  periodKey,
  amount = 1,
}: RefundQuotaParams): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "usage_counters"
    SET "count" = GREATEST("count" - ${amount}, 0), "updated_at" = now()
    WHERE "user_id" = ${userId}
      AND "metric" = ${metric}::"UsageMetric"
      AND "period_key" = ${periodKey}
  `;
}
