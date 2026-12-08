"use client";

import { useQuery } from "@tanstack/react-query";
import { FolderOpen, Home } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { formatDate, pluralize } from "@/lib/format";
import { formatMinorUnits } from "@/lib/money";
import { queryKeys } from "@/lib/query/query-keys";

import { CaseDialog } from "./case-dialog";
import { CASE_TYPE_LABELS, type CaseRow } from "./case-types";

function CaseCard({ item }: { item: CaseRow }) {
  const lease = [item.leaseStart, item.leaseEnd].every(Boolean)
    ? `${formatDate(item.leaseStart)} to ${formatDate(item.leaseEnd)}`
    : null;

  return (
    <li className="relative flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-lime/15 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
          <Home className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <Link
            href={`/cases/${item.id}`}
            className="block truncate font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
          >
            {item.title}
          </Link>
          <p className="truncate text-sm text-muted-foreground">
            {[item.propertyAddress, item.counterpartyName].filter(Boolean).join(" · ") || CASE_TYPE_LABELS[item.type]}
          </p>
          <p className="text-xs text-muted-foreground">
            {[
              CASE_TYPE_LABELS[item.type],
              lease,
              item.depositAmountMinor === null ? null : `Deposit ${formatMinorUnits(item.depositAmountMinor, item.currency)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground sm:text-right">
        {pluralize(item.roomCount, "room")} · {pluralize(item.photoCount, "photo")}
      </p>
    </li>
  );
}

export function CasesView() {
  const query = useQuery({
    queryKey: queryKeys.cases.list(),
    queryFn: ({ signal }) => apiFetch<{ cases: CaseRow[] }>("/api/cases", { signal }),
  });

  if (query.isPending) return <ListSkeleton rows={4} />;
  if (query.isError) {
    return <ErrorState error={query.error} title="We could not load your cases" onRetry={() => void query.refetch()} />;
  }

  const cases = query.data.cases;
  if (cases.length === 0) {
    return (
      <EmptyState
        icon={FolderOpen}
        title="No cases yet"
        description="Moving out? Create a case to keep your lease and your move-in and move-out photos together, then compare them if there is a deposit dispute."
        action={<CaseDialog trigger={<Button className="h-10 rounded-full px-5">Create a case</Button>} />}
      />
    );
  }

  return (
    <ul className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft" aria-label="Cases">
      {cases.map((item) => (
        <CaseCard key={item.id} item={item} />
      ))}
    </ul>
  );
}
