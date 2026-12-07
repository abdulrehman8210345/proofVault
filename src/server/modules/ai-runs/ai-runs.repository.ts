import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { AiRunKind } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

export async function createAiRun(data: Prisma.AiRunUncheckedCreateInput): Promise<string> {
  const { id } = await prisma.aiRun.create({ data, select: { id: true } });
  return id;
}

export type AiUsageTotalsRow = {
  calls: number;
  errors: number;
  fallbackCalls: number;
  avgLatencyMs: number | null;
  inputTokens: number;
  outputTokens: number;
};

export type AiUsageByKindRow = {
  kind: AiRunKind;
  calls: number;
  errors: number;
  avgLatencyMs: number | null;
};

export type AiUsageByDayRow = {
  day: string;
  kind: AiRunKind;
  calls: number;
  errors: number;
};

export async function aggregateAiUsageTotals(userId: string, since: Date): Promise<AiUsageTotalsRow> {
  const [row] = await prisma.$queryRaw<AiUsageTotalsRow[]>(Prisma.sql`
    SELECT
      COUNT(*)::int AS "calls",
      COUNT(*) FILTER (WHERE status = 'ERROR')::int AS "errors",
      COUNT(*) FILTER (WHERE provider = 'GROQ')::int AS "fallbackCalls",
      ROUND(AVG(latency_ms))::int AS "avgLatencyMs",
      COALESCE(SUM(input_tokens), 0)::int AS "inputTokens",
      COALESCE(SUM(output_tokens), 0)::int AS "outputTokens"
    FROM ai_runs
    WHERE user_id = ${userId} AND created_at >= ${since}
  `);
  return row;
}

export function aggregateAiUsageByKind(userId: string, since: Date): Promise<AiUsageByKindRow[]> {
  return prisma.$queryRaw<AiUsageByKindRow[]>(Prisma.sql`
    SELECT
      kind,
      COUNT(*)::int AS "calls",
      COUNT(*) FILTER (WHERE status = 'ERROR')::int AS "errors",
      ROUND(AVG(latency_ms))::int AS "avgLatencyMs"
    FROM ai_runs
    WHERE user_id = ${userId} AND created_at >= ${since}
    GROUP BY kind
    ORDER BY COUNT(*) DESC
  `);
}

export function aggregateAiUsageByDay(
  userId: string,
  since: Date,
  timeZone: string,
): Promise<AiUsageByDayRow[]> {
  return prisma.$queryRaw<AiUsageByDayRow[]>(Prisma.sql`
    SELECT
      to_char((created_at AT TIME ZONE ${timeZone})::date, 'YYYY-MM-DD') AS "day",
      kind,
      COUNT(*)::int AS "calls",
      COUNT(*) FILTER (WHERE status = 'ERROR')::int AS "errors"
    FROM ai_runs
    WHERE user_id = ${userId} AND created_at >= ${since}
    GROUP BY 1, kind
    ORDER BY 1 DESC, kind
  `);
}
