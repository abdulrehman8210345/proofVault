"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CircleAlert, Info, LoaderCircle, TriangleAlert, X } from "lucide-react";

import { Panel } from "@/components/app/panel";
import { ComparisonStatusBadge, FindingDecisionBadge, StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import type { FindingSeverity } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { CaseComparison, CaseFinding } from "./case-types";

const SEVERITY = {
  MINOR: { label: "Minor", tone: "neutral", icon: Info },
  MODERATE: { label: "Moderate", tone: "warning", icon: CircleAlert },
  MAJOR: { label: "Major", tone: "danger", icon: TriangleAlert },
} satisfies Record<FindingSeverity, { label: string; tone: StatusTone; icon: typeof Info }>;

function photoSrc(documentId: string): string {
  return `/api/documents/${documentId}/download?inline=1`;
}

function FindingRow({ caseId, finding }: { caseId: string; finding: CaseFinding }) {
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (decision: "CONFIRMED" | "REJECTED") =>
      apiFetch(`/api/findings/${finding.id}`, { method: "PATCH", body: { decision } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
    },
  });

  return (
    <li className="space-y-3 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge {...SEVERITY[finding.severity]} />
        <span className="font-medium">{finding.area}</span>
        <span className="text-xs text-muted-foreground">{Math.round(finding.confidence * 100)}% sure</span>
        <span className="ml-auto">
          <FindingDecisionBadge decision={finding.decision} />
        </span>
      </div>
      <p className="text-sm break-words">{finding.description}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={finding.decision === "CONFIRMED" ? "default" : "outline"}
          className="rounded-full"
          disabled={decide.isPending}
          onClick={() => decide.mutate("CONFIRMED")}
        >
          {decide.isPending && decide.variables === "CONFIRMED" ? <LoaderCircle className="animate-spin" aria-hidden /> : <Check aria-hidden />}
          Confirm damage
        </Button>
        <Button
          size="sm"
          variant={finding.decision === "REJECTED" ? "default" : "outline"}
          className="rounded-full"
          disabled={decide.isPending}
          onClick={() => decide.mutate("REJECTED")}
        >
          {decide.isPending && decide.variables === "REJECTED" ? <LoaderCircle className="animate-spin" aria-hidden /> : <X aria-hidden />}
          Not an issue
        </Button>
      </div>
    </li>
  );
}

export function FindingsPanel({ caseId, comparisons }: { caseId: string; comparisons: CaseComparison[] }) {
  if (comparisons.length === 0) return null;

  return (
    <section className="space-y-4" aria-labelledby="comparison-results">
      <div className="space-y-1">
        <h2 id="comparison-results" className="font-heading text-lg font-semibold">
          Comparison results
        </h2>
        <p className="text-sm text-muted-foreground">
          The AI only suggests differences. Nothing counts until you confirm it, and only confirmed findings go into a
          deposit dispute letter.
        </p>
      </div>

      {comparisons.map((comparison) => (
        <Panel key={comparison.id} className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-heading text-base font-semibold">{comparison.roomName}</h3>
            <ComparisonStatusBadge status={comparison.status} />
          </div>

          <div className="grid max-w-xl grid-cols-2 gap-3">
            {[
              { label: "Move-in", id: comparison.moveInDocumentId },
              { label: "Move-out", id: comparison.moveOutDocumentId },
            ].map(({ label, id }) => (
              <figure key={label} className="space-y-1.5">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-teal/15 bg-muted/50">
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed storage redirect, not optimisable */}
                  <img src={photoSrc(id)} alt={`${comparison.roomName} ${label.toLowerCase()}`} loading="lazy" className="size-full object-cover" />
                </div>
                <figcaption className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</figcaption>
              </figure>
            ))}
          </div>

          {comparison.status === "COMPLETED" ? (
            <>
              {comparison.summary ? <p className="text-sm break-words">{comparison.summary}</p> : null}
              {comparison.findings.length === 0 ? (
                <p className="rounded-xl bg-lime/25 px-4 py-3 text-sm">No differences were found in this room.</p>
              ) : (
                <ul className="divide-y divide-teal/10">
                  {comparison.findings.map((finding) => (
                    <FindingRow key={finding.id} caseId={caseId} finding={finding} />
                  ))}
                </ul>
              )}
            </>
          ) : comparison.status === "FAILED" ? (
            <p className="text-sm text-destructive">This comparison could not be completed. You can run it again.</p>
          ) : (
            <p className="text-sm text-muted-foreground">Comparing the photos. This page updates by itself.</p>
          )}
        </Panel>
      ))}
    </section>
  );
}
