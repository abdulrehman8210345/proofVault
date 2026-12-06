import "server-only";

import { randomUUID } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import type { UsageMetric } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

type ConsumeQuotaParams = {
  userId: string;
  metric: UsageMetric;
  periodKey: string;
  limit: number;
  amount?: number;
  db?: DbClient;
};

export type ConsumeQuotaResult = { allowed: true; used: number } | { allowed: false };

export async function consumeQuota({
  userId,
  metric,
  periodKey,
  limit,
  amount = 1,
  db = prisma,
}: ConsumeQuotaParams): Promise<ConsumeQuotaResult> {
  if (amount > limit) return { allowed: false };

  const rows = await db.$queryRaw<{ count: number }[]>(Prisma.sql`
    INSERT INTO "usage_counters" ("id", "user_id", "metric", "period_key", "count", "updated_at")
    VALUES (${randomUUID()}, ${userId}, ${metric}::"UsageMetric", ${periodKey}, ${amount}, now())
    ON CONFLICT ("user_id", "metric", "period_key")
    DO UPDATE SET
      "count" = "usage_counters"."count" + ${amount},
      "updated_at" = now()
    WHERE "usage_counters"."count" + ${amount} <= ${limit}
    RETURNING "count"
  `);

  const row = rows[0];
  return row ? { allowed: true, used: row.count } : { allowed: false };
}
