"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, LoaderCircle, Mail, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { ClaimStatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/api-error";
import { apiFetch } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { CLAIM_TYPE_LABELS } from "@/lib/labels";
import { refetchWhile } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

import { ClarifyCard } from "./clarify-card";
import { ClaimFacts } from "./claim-facts";
import { ClaimRevisions } from "./claim-revisions";
import { ClaimStepper } from "./claim-stepper";
import { CANCELLABLE_STATUSES, WORKING_STATUSES, type ClaimDetail } from "./claim-types";
import { DraftEditor } from "./draft-editor";

const POLL_INTERVAL_MS = 3000;

function WorkingNotice({ claim }: { claim: ClaimDetail }) {
  const sending = claim.status === "APPROVED";
  const title = sending ? "Sending your letter" : claim.details.facts ? "Drafting your letter" : "Checking your documents";

  return (
    <Alert role="status">
      <LoaderCircle className="animate-spin" aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>This page updates by itself. It usually takes under a minute.</AlertDescription>
    </Alert>
  );
}

function StatusBody({ claim }: { claim: ClaimDetail }) {
  switch (claim.status) {
    case "DRAFTING":
    case "APPROVED":
      return <WorkingNotice claim={claim} />;

    case "NEEDS_INPUT":
      return claim.details.pendingQuestion ? (
        <ClarifyCard claimId={claim.id} question={claim.details.pendingQuestion} />
      ) : (
        <WorkingNotice claim={claim} />
      );

    case "AWAITING_APPROVAL":
      return <DraftEditor key={claim.revisions.length} claim={claim} />;

    case "NOT_ELIGIBLE":
      return (
        <Panel className="space-y-4 p-5 sm:p-6">
          <h2 className="font-heading text-lg font-semibold">This claim does not look eligible</h2>
          <p className="text-sm break-words">
            {claim.details.explanation?.summary ?? "Based on your documents, the terms do not seem to cover this."}
          </p>
          {claim.details.explanation && claim.details.explanation.alternatives.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">What you could do instead</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                {claim.details.explanation.alternatives.map((alternative) => (
                  <li key={alternative}>{alternative}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      );

    case "SENT":
      return (
        <Panel className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime/50 text-lime-ink">
              <Mail className="size-5" aria-hidden />
            </span>
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold">Your letter was sent</h2>
              <p className="text-sm text-muted-foreground">
                Sent to {claim.recipientEmail} on {formatDateTime(claim.sentAt)}. A copy is saved in your vault and
                recorded on your timeline.
              </p>
            </div>
          </div>
          {claim.letterDocumentId ? (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="h-10 rounded-full px-5">
                <a href={`/api/documents/${claim.letterDocumentId}/download`}>
                  <Download aria-hidden />
                  Download the letter
                </a>
              </Button>
              <Button asChild variant="outline" className="h-10 rounded-full px-5">
                <Link href={`/documents/${claim.letterDocumentId}`}>Open in vault</Link>
              </Button>
            </div>
          ) : null}
          {claim.finalBody ? (
            <div className="space-y-2 rounded-xl bg-muted/50 p-4">
              <p className="text-sm font-medium break-words">{claim.draftSubject}</p>
              <p className="text-sm break-words whitespace-pre-wrap">{claim.finalBody}</p>
            </div>
          ) : null}
        </Panel>
      );

    case "FAILED":
      return (
        <Alert variant="destructive" role="alert">
          <TriangleAlert aria-hidden />
          <AlertTitle>This claim could not be completed</AlertTitle>
          <AlertDescription>
            {claim.failureReason ?? "Something went wrong."} Your claim allowance has been returned, so you can start
            it again.
          </AlertDescription>
        </Alert>
      );

    case "REJECTED":
      return (
        <Alert role="status">
          <AlertTitle>You discarded this letter</AlertTitle>
          <AlertDescription>Nothing was sent. Your history below is kept.</AlertDescription>
        </Alert>
      );

    case "CANCELLED":
      return (
        <Alert role="status">
          <AlertTitle>This claim was cancelled</AlertTitle>
          <AlertDescription>Nothing was sent and your claim allowance was returned.</AlertDescription>
        </Alert>
      );

    default:
      return null;
  }
}

export function ClaimDetailView({ claimId }: { claimId: string }) {
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.claims.detail(claimId),
    queryFn: ({ signal }) => apiFetch<ClaimDetail>(`/api/claims/${claimId}`, { signal }),
    refetchInterval: refetchWhile<ClaimDetail>((data) => (data ? WORKING_STATUSES.includes(data.status) : false), POLL_INTERVAL_MS),
  });

  const cancel = useMutation({
    mutationFn: () => apiFetch(`/api/claims/${claimId}/cancel`, { method: "POST" }),
    meta: { successMessage: "Claim cancelled." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.detail(claimId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
    },
  });

  if (query.isPending) return <Skeleton className="h-[60dvh]" aria-busy="true" aria-label="Loading" />;

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.code === "NOT_FOUND";
    return (
      <ErrorState
        error={query.error}
        title={notFound ? "Claim not found" : "We could not load this claim"}
        onRetry={notFound ? undefined : () => void query.refetch()}
      />
    );
  }

  const claim = query.data;
  const subject = claim.item?.name ?? claim.case?.title ?? "Removed item";
  const subjectHref = claim.item ? `/vault/${claim.item.id}` : claim.case ? `/cases/${claim.case.id}` : null;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/claims">
            <ArrowLeft aria-hidden />
            All claims
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl leading-tight break-words sm:text-3xl">{CLAIM_TYPE_LABELS[claim.type]}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <ClaimStatusBadge status={claim.status} />
              {subjectHref ? (
                <Link href={subjectHref} className="hover:text-teal">
                  {subject}
                </Link>
              ) : (
                <span>{subject}</span>
              )}
              <span>Started {formatDateTime(claim.createdAt)}</span>
            </div>
          </div>
          {CANCELLABLE_STATUSES.includes(claim.status) ? (
            <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => setCancelling(true)}>
              Cancel claim
            </Button>
          ) : null}
        </div>
      </div>

      <Panel className="p-4 sm:p-5">
        <ClaimStepper status={claim.status} hasVerdict={claim.eligibility !== null} />
      </Panel>

      <Panel className="space-y-2 p-5 sm:p-6">
        <h2 className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">What you told us</h2>
        <p className="text-sm break-words whitespace-pre-wrap">{claim.issueDescription}</p>
        {claim.details.clarifications.length > 0 ? (
          <ul className="mt-3 space-y-2 border-t border-teal/10 pt-3 text-sm">
            {claim.details.clarifications.map((clarification) => (
              <li key={clarification.question}>
                <p className="text-muted-foreground">{clarification.question}</p>
                <p className="break-words">{clarification.answer}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>

      <StatusBody claim={claim} />

      <ClaimFacts claim={claim} />
      <ClaimRevisions revisions={claim.revisions} />

      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title="Cancel this claim?"
        description="Nothing will be sent and your claim allowance is returned."
        confirmLabel="Cancel claim"
        cancelLabel="Keep it"
        destructive
        onConfirm={() => cancel.mutateAsync()}
      />
    </div>
  );
}
