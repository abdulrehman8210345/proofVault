"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { LoaderCircle, Scale, SearchX } from "lucide-react";
import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { ClaimStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClaimStatus } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { formatTimestampDate } from "@/lib/format";
import { CLAIM_TYPE_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";
import { refetchWhile } from "@/lib/query/query-client";

import { StartClaimSheet } from "./start-claim-sheet";
import type { ClaimListPage, ClaimRow } from "./claim-types";

const ALL = "ALL";
const PAGE_SIZE = 20;
const POLL_INTERVAL_MS = 5000;

const STATUS_FILTERS = [
  [ClaimStatus.NEEDS_INPUT, "Needs your answer"],
  [ClaimStatus.AWAITING_APPROVAL, "Awaiting approval"],
  [ClaimStatus.DRAFTING, "Drafting"],
  [ClaimStatus.SENT, "Sent"],
  [ClaimStatus.NOT_ELIGIBLE, "Not eligible"],
  [ClaimStatus.CANCELLED, "Cancelled"],
] as const;

function ClaimListRow({ claim }: { claim: ClaimRow }) {
  const subject = claim.item?.name ?? claim.case?.title ?? "Removed item";

  return (
    <li className="relative flex flex-col gap-2 px-4 py-4 transition-colors hover:bg-lime/15 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <Link
          href={`/claims/${claim.id}`}
          className="block truncate font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
        >
          {CLAIM_TYPE_LABELS[claim.type]} · {subject}
        </Link>
        <p className="truncate text-sm text-muted-foreground">{claim.issueDescription}</p>
        <p className="text-xs text-muted-foreground">
          {claim.sentAt ? `Sent ${formatTimestampDate(claim.sentAt)}` : `Started ${formatTimestampDate(claim.createdAt)}`}
        </p>
      </div>
      <ClaimStatusBadge status={claim.status} />
    </li>
  );
}

export function ClaimsView() {
  const [status, setStatus] = useQueryState("status", parseAsStringLiteral(Object.values(ClaimStatus)));

  const query = useInfiniteQuery({
    queryKey: queryKeys.claims.list({ status }),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiFetch<ClaimListPage>("/api/claims", { query: { status, cursor: pageParam, limit: PAGE_SIZE }, signal }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    refetchInterval: refetchWhile(
      (data) => data?.pages.some((page) => page.claims.some((claim) => claim.status === "DRAFTING")) ?? false,
      POLL_INTERVAL_MS,
    ),
  });

  const claims = query.data?.pages.flatMap((page) => page.claims) ?? [];

  return (
    <div className="space-y-5">
      <Select value={status ?? ALL} onValueChange={(value) => void setStatus(value === ALL ? null : (value as ClaimStatus))}>
        <SelectTrigger className="h-10 w-full rounded-full sm:w-60" aria-label="Filter by status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All claims</SelectItem>
          {STATUS_FILTERS.map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {query.isPending ? (
        <ListSkeleton rows={4} />
      ) : query.isError ? (
        <ErrorState error={query.error} title="We could not load your claims" onRetry={() => void query.refetch()} />
      ) : claims.length === 0 ? (
        status ? (
          <EmptyState
            icon={SearchX}
            title="No claims with this status"
            description="Try another filter."
            action={
              <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => void setStatus(null)}>
                Show all claims
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Scale}
            title="No claims yet"
            description="When a product fails or a return window is closing, start a claim and we will draft the letter for you to review."
            action={
              <StartClaimSheet trigger={<Button className="h-10 rounded-full px-5">Start a claim</Button>} />
            }
          />
        )
      ) : (
        <>
          <ul className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft" aria-label="Claims">
            {claims.map((claim) => (
              <ClaimListRow key={claim.id} claim={claim} />
            ))}
          </ul>
          {query.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                className="h-10 rounded-full px-6"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
