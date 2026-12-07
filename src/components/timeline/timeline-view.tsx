"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { FileDown, History, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";

import type { ItemListPage } from "@/components/items/item-types";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EvidenceEventType } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { EVIDENCE_EVENT_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";

import { describeEvent } from "./describe-event";
import { EventIcon } from "./event-icon";
import { ReportDownloadButton } from "./report-download";
import type { TimelineEvent, TimelinePage } from "./timeline-types";
import { VerifyPanel } from "./verify-panel";

const ALL = "ALL";
const PAGE_SIZE = 30;

function subjectHref(event: TimelineEvent): string | null {
  switch (event.subjectType) {
    case "document":
      return event.type === "DOCUMENT_DELETED" ? null : `/documents/${event.subjectId}`;
    case "item":
      return `/vault/${event.subjectId}`;
    case "case":
      return `/cases/${event.subjectId}`;
    case "claim":
      return `/claims/${event.subjectId}`;
    default:
      return null;
  }
}

function EventRow({ event }: { event: TimelineEvent }) {
  const { title, detail } = describeEvent(event);
  const href = subjectHref(event);

  return (
    <li className="flex gap-4 px-4 py-4">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <EventIcon type={event.type} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium break-words">
          {href ? (
            <Link href={href} className="hover:text-teal">
              {title}
            </Link>
          ) : (
            title
          )}
        </p>
        {detail ? <p className="text-sm break-words text-muted-foreground">{detail}</p> : null}
        <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <time dateTime={event.occurredAt}>{formatDateTime(event.occurredAt)}</time>
          <span className="font-mono">
            #{event.seq} · {event.eventHash.slice(0, 10)}
          </span>
        </p>
      </div>
    </li>
  );
}

function ReportDialog() {
  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState<string>("");
  const items = useQuery({
    queryKey: queryKeys.items.list({ picker: true }),
    queryFn: ({ signal }) => apiFetch<ItemListPage>("/api/items", { query: { limit: 100 }, signal }),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 rounded-full px-5">
          <FileDown aria-hidden />
          Evidence report
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Download an evidence report</DialogTitle>
          <DialogDescription>
            A PDF with the item, its documents, their fingerprints and the timeline, ready to hand to a seller or landlord.
          </DialogDescription>
        </DialogHeader>
        <Select value={itemId} onValueChange={setItemId}>
          <SelectTrigger className="h-10 w-full rounded-full" aria-label="Item for the evidence report">
            <SelectValue placeholder={items.isPending ? "Loading items" : "Choose an item"} />
          </SelectTrigger>
          <SelectContent>
            {items.data?.items.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {items.data && items.data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add an item first, then you can download its report.</p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => setOpen(false)}>
            Close
          </Button>
          <ReportDownloadButton itemId={itemId || undefined} label="Download PDF" />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TimelineView() {
  const [type, setType] = useQueryState("type", parseAsStringLiteral(Object.values(EvidenceEventType)));

  const query = useInfiniteQuery({
    queryKey: queryKeys.evidence.timeline({ type }),
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiFetch<TimelinePage>("/api/evidence/events", {
        query: { type, beforeSeq: pageParam, limit: PAGE_SIZE },
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.nextBeforeSeq ?? undefined,
  });

  const events = query.data?.pages.flatMap((page) => page.events) ?? [];

  return (
    <div className="space-y-6">
      <VerifyPanel />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Select value={type ?? ALL} onValueChange={(value) => void setType(value === ALL ? null : (value as EvidenceEventType))}>
          <SelectTrigger className="h-10 w-full rounded-full sm:w-64" aria-label="Filter by event type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All events</SelectItem>
            {Object.entries(EVIDENCE_EVENT_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ReportDialog />
      </div>

      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} title="We could not load your timeline" onRetry={() => void query.refetch()} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={History}
          title={type ? "No events of this type" : "Nothing on your timeline yet"}
          description={
            type
              ? "Try another event type."
              : "Uploads, edits and checks are recorded here as soon as they happen."
          }
        />
      ) : (
        <>
          <ol
            className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft"
            aria-label="Evidence timeline"
          >
            {events.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ol>
          {query.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                className="h-10 rounded-full px-6"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                Load older events
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
