"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { ErrorState } from "@/components/shared/error-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { AiUsageSummary } from "./settings-types";

const RANGES = [7, 30, 90] as const;

const KIND_LABELS: Record<string, string> = {
  CLASSIFY: "Sorting documents",
  EXTRACT: "Reading documents",
  EMBED: "Search indexing",
  QA: "Ask answers",
  ELIGIBILITY: "Claim eligibility",
  DRAFT: "Claim letters",
  CRITIQUE: "Letter checks",
  COMPARE_PHOTOS: "Photo comparison",
};

function percent(value: number): string {
  return `${(value * 100).toFixed(value > 0 && value < 0.1 ? 1 : 0)}%`;
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-teal/10 bg-muted/30 px-4 py-3">
      <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</p>
      <p className="mt-1 text-xl font-medium tabular-nums">{value}</p>
    </div>
  );
}

export function AiUsageCard() {
  const [days, setDays] = useState<number>(30);

  const query = useQuery({
    queryKey: queryKeys.me.aiUsage(days),
    queryFn: ({ signal }) => apiFetch<AiUsageSummary>("/api/me/ai-usage", { query: { days }, signal }),
  });

  const maxCalls = Math.max(1, ...(query.data?.byDay.map((entry) => entry.calls) ?? [1]));

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-medium">AI usage</h2>
          <p className="text-sm text-muted-foreground">How often models were called for you, and how reliably.</p>
        </div>
        <Select value={String(days)} onValueChange={(value) => setDays(Number(value))}>
          <SelectTrigger className="h-9 w-36 rounded-full" aria-label="Time range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGES.map((range) => (
              <SelectItem key={range} value={String(range)}>
                Last {range} days
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isPending ? (
        <Skeleton className="h-48" aria-busy="true" aria-label="Loading" />
      ) : query.isError ? (
        <ErrorState error={query.error} title="We could not load AI usage" onRetry={() => void query.refetch()} />
      ) : query.data.calls === 0 ? (
        <p className="rounded-xl bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
          No AI calls in this period yet. Upload a document or ask a question and it will show up here.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Calls" value={query.data.calls.toLocaleString()} />
            <Tile label="Error rate" value={percent(query.data.errorRate)} />
            <Tile label="Fallback rate" value={percent(query.data.fallbackRate)} />
            <Tile
              label="Avg time"
              value={query.data.avgLatencyMs === null ? "n/a" : `${(query.data.avgLatencyMs / 1000).toFixed(1)} s`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-sm font-medium">By task</h3>
              <ul className="divide-y divide-teal/10 rounded-xl border border-teal/10">
                {query.data.byKind.map((row) => (
                  <li key={row.kind} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span>{KIND_LABELS[row.kind] ?? row.kind}</span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {row.calls} calls{row.errors > 0 ? ` · ${row.errors} failed` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium">Calls per day</h3>
              <div className="flex h-32 items-end gap-1 rounded-xl border border-teal/10 p-3" role="img" aria-label="Calls per day">
                {query.data.byDay.map((entry) => (
                  <div
                    key={entry.day}
                    title={`${entry.day}: ${entry.calls} calls`}
                    className="min-w-1 flex-1 rounded-t bg-teal/70"
                    style={{ height: `${Math.max(6, (entry.calls / maxCalls) * 100)}%` }}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {query.data.inputTokens.toLocaleString()} tokens in, {query.data.outputTokens.toLocaleString()} out.
              </p>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}
