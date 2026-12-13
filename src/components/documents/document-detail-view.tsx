"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, LoaderCircle, Pencil, RotateCw, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsInteger, useQueryState } from "nuqs";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { DocumentStatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DocumentKind } from "@/generated/prisma/enums";
import { isApiError } from "@/lib/api/api-error";
import { apiFetch } from "@/lib/api/client";
import { formatBytes, formatDate, formatDateTime } from "@/lib/format";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";
import { formatMinorUnits } from "@/lib/money";
import { refetchWhile } from "@/lib/query/query-client";
import { queryKeys } from "@/lib/query/query-keys";

import { downloadHref, useDeleteDocument, useRetryDocument } from "./document-actions";
import { DocumentPreview } from "./document-preview";
import { isInFlight, type DocumentDetail } from "./document-types";
import { ExtractionFields } from "./extraction-fields";
import { FixItemDialog } from "./fix-item-dialog";
import { IntegrityPanel } from "./integrity-panel";
import { LinkItem } from "./link-item";

const POLL_INTERVAL_MS = 3000;

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">{label}</dt>
      <dd className="text-sm break-words">{value || <span className="text-muted-foreground">Not found</span>}</dd>
    </div>
  );
}

function ItemDetails({ document, onFix }: { document: DocumentDetail; onFix: () => void }) {
  const item = document.item;
  if (!item) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-heading text-base font-semibold">
          <Link href={`/vault/${item.id}`} className="hover:text-teal">
            {item.name}
          </Link>
        </h3>
        <Button variant="outline" size="sm" className="rounded-full" onClick={onFix}>
          <Pencil aria-hidden />
          Fix details
        </Button>
      </div>
      <dl className="divide-y divide-teal/10">
        <DetailRow label="Merchant" value={item.merchant} />
        <DetailRow label="Brand" value={item.brand} />
        <DetailRow label="Model" value={item.model} />
        <DetailRow label="Serial number" value={item.serialNumber} />
        <DetailRow label="Purchased" value={item.purchaseDate ? formatDate(item.purchaseDate) : null} />
        <DetailRow label="Price" value={item.priceMinor === null ? null : formatMinorUnits(item.priceMinor, item.currency)} />
        <DetailRow label="Warranty" value={item.warrantyMonths ? `${item.warrantyMonths} months` : null} />
        <DetailRow label="Warranty ends" value={item.warrantyEndsAt ? formatDate(item.warrantyEndsAt) : null} />
        <DetailRow label="Return window" value={item.returnWindowDays ? `${item.returnWindowDays} days` : null} />
        <DetailRow label="Return deadline" value={item.returnDeadline ? formatDate(item.returnDeadline) : null} />
        {item.notes ? <DetailRow label="Notes" value={item.notes} /> : null}
      </dl>
    </div>
  );
}

function ChangeKind({ document }: { document: DocumentDetail }) {
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (kind: DocumentKind) =>
      apiFetch(`/api/documents/${document.id}`, { method: "PATCH", body: { kind } }),
    meta: { successMessage: "Document type updated." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
  });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Document type</span>
      <Select
        value={document.kind}
        disabled={update.isPending}
        onValueChange={(value) => update.mutate(value as DocumentKind)}
      >
        <SelectTrigger className="h-9 w-44 rounded-full" aria-label="Document type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(DOCUMENT_KIND_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ProcessingNotice({ status }: { status: DocumentDetail["status"] }) {
  return (
    <Alert role="status">
      <LoaderCircle className="animate-spin" aria-hidden />
      <AlertTitle>{status === "PROCESSING" ? "Reading this document" : "Queued for reading"}</AlertTitle>
      <AlertDescription>This page updates by itself. It usually takes under a minute.</AlertDescription>
    </Alert>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-[60dvh]" />
      <Skeleton className="h-[60dvh]" />
    </div>
  );
}

export function DocumentDetailView({ documentId }: { documentId: string }) {
  const router = useRouter();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [fixing, setFixing] = useState(false);
  const deleteDocument = useDeleteDocument(() => router.replace("/documents"));
  const retry = useRetryDocument();
  const [page] = useQueryState("page", parseAsInteger);

  const query = useQuery({
    queryKey: queryKeys.documents.detail(documentId),
    queryFn: ({ signal }) => apiFetch<DocumentDetail>(`/api/documents/${documentId}`, { signal }),
    refetchInterval: refetchWhile<DocumentDetail>((data) => isInFlight(data?.status), POLL_INTERVAL_MS),
  });

  if (query.isPending) return <DetailSkeleton />;

  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.code === "NOT_FOUND";
    return (
      <ErrorState
        error={query.error}
        title={notFound ? "Document not found" : "We could not load this document"}
        onRetry={notFound ? undefined : () => void query.refetch()}
      />
    );
  }

  const document = query.data;
  const extraction = document.extraction;
  const hasRelated = Boolean(document.item) || document.attachments.length > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/documents">
            <ArrowLeft aria-hidden />
            All documents
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl leading-tight break-words sm:text-3xl">{document.originalFilename}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <DocumentStatusBadge status={document.status} />
              <span>{DOCUMENT_KIND_LABELS[document.kind]}</span>
              <span>{formatBytes(document.sizeBytes)}</span>
              <span>Added {formatDateTime(document.createdAt)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {document.status !== "PENDING_UPLOAD" ? (
              <Button asChild variant="outline" className="h-10 rounded-full px-5">
                <a href={downloadHref(document.id)}>
                  <Download aria-hidden />
                  Download
                </a>
              </Button>
            ) : null}
            {document.status === "FAILED" ? (
              <Button className="h-10 rounded-full px-5" disabled={retry.isPending} onClick={() => retry.mutate(document.id)}>
                {retry.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <RotateCw aria-hidden />}
                Try again
              </Button>
            ) : null}
            <Button variant="outline" className="h-10 rounded-full px-5 text-destructive" onClick={() => setConfirmingDelete(true)}>
              <Trash2 aria-hidden />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {isInFlight(document.status) ? <ProcessingNotice status={document.status} /> : null}

      {document.status === "FAILED" ? (
        <Alert variant="destructive" role="alert">
          <TriangleAlert aria-hidden />
          <AlertTitle>We could not read this document</AlertTitle>
          <AlertDescription>
            {document.errorMessage ?? "Something went wrong while reading it."} You can try again, or download the file.
          </AlertDescription>
        </Alert>
      ) : null}

      {document.status === "NEEDS_REVIEW" ? (
        <Alert role="status">
          <TriangleAlert aria-hidden />
          <AlertTitle>Please check the extracted details</AlertTitle>
          <AlertDescription>
            Some fields were hard to read. Use Fix details to correct them and clear this flag.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <DocumentPreview document={document} page={page} />

        <Panel className="p-5 sm:p-6">
          <Tabs defaultValue="details">
            <TabsList className="mb-4">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="text">Text</TabsTrigger>
              <TabsTrigger value="integrity">Integrity</TabsTrigger>
              {hasRelated ? <TabsTrigger value="related">Related</TabsTrigger> : null}
            </TabsList>

            <TabsContent value="details" className="space-y-5">
              <ChangeKind document={document} />
              <LinkItem document={document} />
              {document.item ? (
                <ItemDetails document={document} onFix={() => setFixing(true)} />
              ) : extraction ? (
                <ExtractionFields fields={extraction.fields} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isInFlight(document.status)
                    ? "Details will appear here once the document has been read."
                    : "No details were extracted from this document."}
                </p>
              )}
            </TabsContent>

            <TabsContent value="text">
              {document.extractedText ? (
                <pre className="max-h-[60dvh] overflow-auto rounded-xl bg-muted/50 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                  {document.extractedText}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">No text has been read from this document yet.</p>
              )}
            </TabsContent>

            <TabsContent value="integrity">
              <IntegrityPanel document={document} />
            </TabsContent>

            {hasRelated ? (
              <TabsContent value="related" className="space-y-4">
                {document.item ? (
                  <p className="text-sm">
                    Belongs to{" "}
                    <Link href={`/vault/${document.item.id}`} className="font-medium text-teal underline-offset-4 hover:underline">
                      {document.item.name}
                    </Link>
                  </p>
                ) : null}
                {document.attachments.length > 0 ? (
                  <ul className="divide-y divide-teal/10 rounded-xl border border-teal/10">
                    {document.attachments.map((attachment) => (
                      <li key={attachment.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                        <Link href={`/documents/${attachment.id}`} className="min-w-0 truncate text-sm font-medium hover:text-teal">
                          {attachment.originalFilename}
                        </Link>
                        <DocumentStatusBadge status={attachment.status} />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </TabsContent>
            ) : null}
          </Tabs>
        </Panel>
      </div>

      {document.item ? <FixItemDialog item={document.item} open={fixing} onOpenChange={setFixing} /> : null}

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this document?"
        description={`${document.originalFilename} will be removed from your vault. Its record stays in your evidence timeline.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => deleteDocument.mutateAsync(document.id)}
      />
    </div>
  );
}
