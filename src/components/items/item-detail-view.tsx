"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowLeft, FileText, MessageSquare, Pencil, Scale, TriangleAlert, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StartClaimSheet } from "@/components/claims/start-claim-sheet";
import { FixItemDialog } from "@/components/documents/fix-item-dialog";
import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DeadlineChip } from "@/components/shared/deadline-chip";
import { ErrorState } from "@/components/shared/error-state";
import { DocumentStatusBadge, ItemStatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportDownloadButton } from "@/components/timeline/report-download";
import { isApiError } from "@/lib/api/api-error";
import { apiFetch } from "@/lib/api/client";
import { formatBytes, formatDate, formatTimestampDate, pluralize } from "@/lib/format";
import { DOCUMENT_KIND_LABELS, REMINDER_TYPE_LABELS } from "@/lib/labels";
import { formatMinorUnits } from "@/lib/money";
import { queryKeys } from "@/lib/query/query-keys";
import { useUiStore } from "@/stores/ui-store";

import type { ItemDetail } from "./item-types";

const REMINDER_STATUS_LABEL = { PENDING: "Scheduled", SENT: "Sent", CANCELLED: "Cancelled", FAILED: "Failed" } as const;

function reminderLabel(reminder: ItemDetail["reminders"][number], item: ItemDetail): string {
  const base = REMINDER_TYPE_LABELS[reminder.type];
  const deadline = reminder.type === "WARRANTY_EXPIRY" ? item.warrantyEndsAt : reminder.type === "RETURN_DEADLINE" ? item.returnDeadline : null;
  if (!deadline) return base;

  const leadDays = Math.round(
    (new Date(deadline.slice(0, 10)).getTime() - new Date(reminder.remindAt.slice(0, 10)).getTime()) / 86_400_000,
  );
  return leadDays > 0 ? `${base} in ${pluralize(leadDays, "day")}` : base;
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</dt>
      <dd className="text-sm break-words">{value || <span className="text-muted-foreground">Not set</span>}</dd>
    </div>
  );
}

function DeadlineTile({ title, date, noun, note }: { title: string; date: string | null; noun: string; note: string }) {
  return (
    <Panel className="space-y-2 p-5">
      <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{title}</p>
      {date ? (
        <>
          <p className="text-xl font-medium">{formatDate(date)}</p>
          <DeadlineChip date={date} noun={noun} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{note}</p>
      )}
    </Panel>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-24" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}

export function ItemDetailView({ itemId }: { itemId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const openChat = useUiStore((state) => state.openChat);
  const openUploadSheet = useUiStore((state) => state.openUploadSheet);
  const [editing, setEditing] = useState(false);
  const [confirmingArchive, setConfirmingArchive] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.items.detail(itemId),
    queryFn: ({ signal }) => apiFetch<ItemDetail>(`/api/items/${itemId}`, { signal }),
  });

  const archive = useMutation({
    mutationFn: () => apiFetch(`/api/items/${itemId}/archive`, { method: "POST" }),
    meta: { successMessage: "Item archived. Its reminders were cancelled." },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.items.detail(itemId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
      router.replace("/vault");
      router.refresh();
    },
  });

  if (query.isPending) return <DetailSkeleton />;

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.code === "NOT_FOUND";
    return (
      <ErrorState
        error={query.error}
        title={notFound ? "Item not found" : "We could not load this item"}
        onRetry={notFound ? undefined : () => void query.refetch()}
      />
    );
  }

  const item = query.data;
  const subtitle = [item.brand, item.model].filter(Boolean).join(" ");
  const archived = item.status === "ARCHIVED";

  function askAboutItem() {
    openChat({ type: "ITEM", id: itemId });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/vault">
            <ArrowLeft aria-hidden />
            All items
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl leading-tight break-words sm:text-3xl">{item.name}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <ItemStatusBadge status={item.status} />
              {subtitle ? <span>{subtitle}</span> : null}
              {item.merchant ? <span>{item.merchant}</span> : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-10 rounded-full px-5" onClick={askAboutItem}>
              <MessageSquare aria-hidden />
              Ask about this item
            </Button>
            {archived ? null : (
              <StartClaimSheet
                itemId={itemId}
                trigger={
                  <Button className="h-10 rounded-full px-5">
                    <Scale aria-hidden />
                    Start claim
                  </Button>
                }
              />
            )}
            <ReportDownloadButton itemId={itemId} label="Evidence report" />
            <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit details
            </Button>
            {archived ? null : (
              <Button
                variant="outline"
                className="h-10 rounded-full px-5"
                onClick={() => setConfirmingArchive(true)}
              >
                <Archive aria-hidden />
                Archive
              </Button>
            )}
          </div>
        </div>
      </div>

      {item.needsReview ? (
        <Alert role="status">
          <TriangleAlert aria-hidden />
          <AlertTitle>Please check these details</AlertTitle>
          <AlertDescription>
            Some fields were hard to read from the receipt. Edit details and save to confirm them.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <DeadlineTile
          title="Warranty"
          date={item.warrantyEndsAt}
          noun="Warranty"
          note="Add a purchase date and warranty length to see when it ends."
        />
        <DeadlineTile
          title="Return window"
          date={item.returnDeadline}
          noun="Return window"
          note="Add a purchase date and return window to see the deadline."
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel className="p-5 sm:p-6">
          <h2 className="mb-1 font-heading text-lg font-semibold">Details</h2>
          <dl className="divide-y divide-teal/10">
            <DetailRow label="Brand" value={item.brand} />
            <DetailRow label="Model" value={item.model} />
            <DetailRow label="Serial number" value={item.serialNumber} />
            <DetailRow label="Merchant" value={item.merchant} />
            <DetailRow label="Purchased" value={item.purchaseDate ? formatDate(item.purchaseDate) : null} />
            <DetailRow
              label="Price"
              value={item.priceMinor === null ? null : formatMinorUnits(item.priceMinor, item.currency)}
            />
            <DetailRow label="Warranty" value={item.warrantyMonths ? `${item.warrantyMonths} months` : null} />
            <DetailRow label="Return window" value={item.returnWindowDays ? `${item.returnWindowDays} days` : null} />
            <DetailRow label="Notes" value={item.notes} />
          </dl>
        </Panel>

        <div className="space-y-6">
          <Panel className="space-y-4 p-5 sm:p-6">
            <h2 className="font-heading text-lg font-semibold">Documents</h2>
            {item.documents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents are attached to this item yet.</p>
            ) : (
              <ul className="divide-y divide-teal/10 rounded-xl border border-teal/10">
                {item.documents.map((document) => (
                  <li key={document.id} className="relative flex items-center gap-3 px-3 py-2.5 hover:bg-lime/15">
                    <FileText className="size-4 shrink-0 text-teal" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/documents/${document.id}`}
                        className="block truncate text-sm font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
                      >
                        {document.originalFilename}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {DOCUMENT_KIND_LABELS[document.kind]} · {formatBytes(document.sizeBytes)}
                      </p>
                    </div>
                    <DocumentStatusBadge status={document.status} />
                  </li>
                ))}
              </ul>
            )}
            {archived ? null : (
              <Button
                variant="outline"
                className="h-10 w-full rounded-full"
                onClick={() => openUploadSheet({ target: { itemId }, label: item.name })}
              >
                <Upload aria-hidden />
                Add documents
              </Button>
            )}
          </Panel>

          <Panel className="space-y-3 p-5 sm:p-6">
            <h2 className="font-heading text-lg font-semibold">Reminders</h2>
            {item.reminders.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {archived
                  ? "Reminders are off for archived items."
                  : "No reminders yet. They are scheduled once the item has a warranty or return deadline."}
              </p>
            ) : (
              <ul className="divide-y divide-teal/10">
                {item.reminders.map((reminder) => (
                  <li key={reminder.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span>{reminderLabel(reminder, item)}</span>
                    <span className="text-muted-foreground">
                      {formatDate(reminder.remindAt)} · {REMINDER_STATUS_LABEL[reminder.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {item.claims.length > 0 ? (
            <Panel className="space-y-3 p-5 sm:p-6">
              <h2 className="font-heading text-lg font-semibold">Claims</h2>
              <ul className="divide-y divide-teal/10">
                {item.claims.map((claim) => (
                  <li key={claim.id} className="py-2.5 text-sm">
                    <Link href={`/claims/${claim.id}`} className="font-medium hover:text-teal">
                      {claim.type.replace("_", " ").toLowerCase()} · {formatTimestampDate(claim.createdAt)}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>

      <FixItemDialog item={item} open={editing} onOpenChange={setEditing} title="Edit item details" />

      <ConfirmDialog
        open={confirmingArchive}
        onOpenChange={setConfirmingArchive}
        title="Archive this item?"
        description="It moves out of your current items and its reminders are cancelled. Its documents and history are kept."
        confirmLabel="Archive"
        onConfirm={() => archive.mutateAsync()}
      />
    </div>
  );
}
