import "server-only";

import type { AiRunKind } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

import {
  aggregateAiUsageByDay,
  aggregateAiUsageByKind,
  aggregateAiUsageTotals,
} from "./ai-runs.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

export type AiUsageSummary = {
  days: number;
  calls: number;
  errors: number;
  errorRate: number;
  fallbackRate: number;
  avgLatencyMs: number | null;
  inputTokens: number;
  outputTokens: number;
  byKind: { kind: AiRunKind; calls: number; errors: number; avgLatencyMs: number | null }[];
  byDay: { day: string; calls: number; errors: number; kinds: Partial<Record<AiRunKind, number>> }[];
};

function rate(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 1000) / 1000;
}

export async function getAiUsageSummary(userId: string, days: number): Promise<AiUsageSummary> {
  const since = new Date(Date.now() - days * DAY_MS);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { timezone: true } });

  const [totals, byKind, byDayAndKind] = await Promise.all([
    aggregateAiUsageTotals(userId, since),
    aggregateAiUsageByKind(userId, since),
    aggregateAiUsageByDay(userId, since, user.timezone),
  ]);

  const byDay = new Map<string, AiUsageSummary["byDay"][number]>();
  for (const row of byDayAndKind) {
    const entry = byDay.get(row.day) ?? { day: row.day, calls: 0, errors: 0, kinds: {} };
    entry.calls += row.calls;
    entry.errors += row.errors;
    entry.kinds[row.kind] = row.calls;
    byDay.set(row.day, entry);
  }

  return {
    days,
    calls: totals.calls,
    errors: totals.errors,
    errorRate: rate(totals.errors, totals.calls),
    fallbackRate: rate(totals.fallbackCalls, totals.calls),
    avgLatencyMs: totals.avgLatencyMs,
    inputTokens: totals.inputTokens,
    outputTokens: totals.outputTokens,
    byKind,
    byDay: [...byDay.values()],
  };
}
