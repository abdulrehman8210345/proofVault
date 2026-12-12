"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleCheck, GitCompareArrows, LoaderCircle, MessageSquare, Pencil, Plus, Scale, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { Panel } from "@/components/app/panel";
import { StartClaimSheet } from "@/components/claims/start-claim-sheet";
import { ErrorState } from "@/components/shared/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportDownloadButton } from "@/components/timeline/report-download";
import { isApiError } from "@/lib/api/api-error";
import { apiFetch } from "@/lib/api/client";
import { formatDate, pluralize } from "@/lib/format";
import { formatMinorUnits } from "@/lib/money";
import { refetchWhile } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";
import { useUiStore } from "@/stores/ui-store";

import { AddRoomDialog } from "./add-room-dialog";
import { CaseDialog } from "./case-dialog";
import { CASE_TYPE_LABELS, isActiveComparison, isPhotoInFlight, type CaseDetail } from "./case-types";
import { CaseDocuments } from "./case-documents";
import { FindingsPanel } from "./findings-panel";
import { RoomCard } from "./room-card";
import { UnassignedPhotos } from "./unassigned-photos";

const POLL_INTERVAL_MS = 4000;

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="space-y-0.5">
      <dt className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</dt>
      <dd className="text-sm break-words">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-24" />
      <Skeleton className="h-32" />
      <Skeleton className="h-72" />
    </div>
  );
}

export function CaseDetailView({ caseId }: { caseId: string }) {
  const queryClient = useQueryClient();
  const openChat = useUiStore((state) => state.openChat);

  const query = useQuery({
    queryKey: queryKeys.cases.detail(caseId),
    queryFn: ({ signal }) => apiFetch<CaseDetail>(`/api/cases/${caseId}`, { signal }),
    refetchInterval: refetchWhile<CaseDetail>(
      (data) =>
        data
          ? data.comparisons.some((comparison) => isActiveComparison(comparison.status)) ||
            data.photos.some((photo) => isPhotoInFlight(photo.status) && photo.status !== "PENDING_UPLOAD") ||
            data.documents.some((document) => isPhotoInFlight(document.status) && document.status !== "PENDING_UPLOAD")
          : false,
      POLL_INTERVAL_MS,
    ),
  });

  const compare = useMutation({
    mutationFn: (roomIds: string[]) => apiFetch(`/api/cases/${caseId}/compare`, { method: "POST", body: { roomIds } }),
    meta: { successMessage: "Comparison started." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
    },
  });

  if (query.isPending) return <DetailSkeleton />;

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.code === "NOT_FOUND";
    return (
      <ErrorState
        error={query.error}
        title={notFound ? "Case not found" : "We could not load this case"}
        onRetry={notFound ? undefined : () => void query.refetch()}
      />
    );
  }

  const detail = query.data;
  const { case: rentalCase, rooms, photos, comparisons, readiness, dispute } = detail;
  const isRental = rentalCase.type === "RENTAL";
  const unassigned = photos.filter((photo) => photo.roomId === null);
  const activeRooms = new Set(comparisons.filter((c) => isActiveComparison(c.status)).map((c) => c.roomId));
  const comparedRooms = new Set(comparisons.filter((c) => c.status !== "FAILED").map((c) => c.roomId));
  const comparableRoomIds = rooms
    .filter((room) => room.isReady && !activeRooms.has(room.roomId) && !comparedRooms.has(room.roomId))
    .map((room) => room.roomId);

  const lease =
    rentalCase.leaseStart && rentalCase.leaseEnd
      ? `${formatDate(rentalCase.leaseStart)} to ${formatDate(rentalCase.leaseEnd)}`
      : null;

  let disputeHint: string | null = null;
  if (!readiness.isReady) disputeHint = "Add move-in and move-out photos for every room first.";
  else if (comparisons.length === 0) disputeHint = "Compare your photos first.";
  else if (dispute.pendingFindings > 0) disputeHint = `Review ${pluralize(dispute.pendingFindings, "finding")} before starting the letter.`;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/cases">
            <ArrowLeft aria-hidden />
            All cases
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{CASE_TYPE_LABELS[rentalCase.type]} case</p>
            <h1 className="text-2xl leading-tight break-words sm:text-3xl">{rentalCase.title}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-10 rounded-full px-5" onClick={() => openChat({ type: "CASE", id: caseId })}>
              <MessageSquare aria-hidden />
              Ask about this case
            </Button>
            <ReportDownloadButton caseId={caseId} label="Evidence report" />
            <CaseDialog
              existing={rentalCase}
              trigger={
                <Button variant="outline" className="h-10 rounded-full px-5">
                  <Pencil aria-hidden />
                  Edit
                </Button>
              }
            />
          </div>
        </div>
      </div>

      <Panel className="p-5 sm:p-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Property" value={rentalCase.propertyAddress} />
          <Fact label="Other party" value={[rentalCase.counterpartyName, rentalCase.counterpartyEmail].filter(Boolean).join(" · ") || null} />
          <Fact label="Lease" value={lease} />
          <Fact
            label="Deposit"
            value={rentalCase.depositAmountMinor === null ? null : formatMinorUnits(rentalCase.depositAmountMinor, rentalCase.currency)}
          />
        </dl>
        {rentalCase.notes ? <p className="mt-4 border-t border-teal/10 pt-4 text-sm break-words whitespace-pre-wrap">{rentalCase.notes}</p> : null}
      </Panel>

      {isRental ? (
        <Panel className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold">Deposit dispute</h2>
              <p className="text-sm text-muted-foreground">
                {dispute.confirmedFindings > 0
                  ? `${pluralize(dispute.confirmedFindings, "confirmed finding")} will be used in the letter.`
                  : "Compare move-in and move-out photos, confirm what is real damage, then draft your letter."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="h-10 rounded-full px-5"
                disabled={comparableRoomIds.length === 0 || compare.isPending}
                onClick={() => compare.mutate(comparableRoomIds)}
              >
                {compare.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <GitCompareArrows aria-hidden />}
                {comparableRoomIds.length > 1 ? "Compare all rooms" : "Compare photos"}
              </Button>
              <StartClaimSheet
                caseId={caseId}
                trigger={
                  <Button className="h-10 rounded-full px-5" disabled={disputeHint !== null}>
                    <Scale aria-hidden />
                    Start deposit dispute
                  </Button>
                }
              />
            </div>
          </div>

          {readiness.isReady ? (
            <p className="flex items-center gap-2 text-sm">
              <CircleCheck className="size-4 text-lime-ink" aria-hidden />
              Every room has move-in and move-out photos.
            </p>
          ) : (
            <Alert role="status">
              <TriangleAlert aria-hidden />
              <AlertTitle>Still needed before you can compare</AlertTitle>
              <AlertDescription>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {readiness.missing.map((missing) => (
                    <li key={missing}>{missing}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}
          {disputeHint && readiness.isReady ? <p className="text-sm text-muted-foreground">{disputeHint}</p> : null}
        </Panel>
      ) : null}

      <CaseDocuments caseId={caseId} title={rentalCase.title} documents={detail.documents} />

      <section className="space-y-4" aria-labelledby="case-rooms">
        <div className="flex items-center justify-between gap-3">
          <h2 id="case-rooms" className="font-heading text-lg font-semibold">
            Rooms and photos
          </h2>
          <AddRoomDialog
            caseId={caseId}
            trigger={
              <Button variant="outline" className="h-10 rounded-full px-5">
                <Plus aria-hidden />
                Add room
              </Button>
            }
          />
        </div>
        {rooms.length === 0 ? (
          <Panel className="px-6 py-10 text-center text-sm text-muted-foreground">
            No rooms yet. Add a room, then upload its move-in and move-out photos.
          </Panel>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {rooms.map((room) => (
              <RoomCard
                key={room.roomId}
                caseId={caseId}
                room={room}
                photos={photos.filter((photo) => photo.roomId === room.roomId)}
              />
            ))}
          </div>
        )}
      </section>

      <UnassignedPhotos caseId={caseId} photos={unassigned} rooms={rooms} />
      <FindingsPanel caseId={caseId} comparisons={comparisons} />
    </div>
  );
}
