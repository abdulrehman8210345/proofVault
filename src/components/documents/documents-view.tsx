"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { FileText, LoaderCircle, Search, SearchX } from "lucide-react";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { DocumentKind, DocumentStatus } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";
import { refetchWhile } from "@/lib/query/query-client";
import { DOCUMENTS_PAGE_SIZE } from "@/lib/validators/document.schema";

import { isInFlight, type DocumentListPage } from "./document-types";
import { DocumentRowItem } from "./document-row";

const POLL_INTERVAL_MS = 4000;
const SEARCH_DEBOUNCE_MS = 350;
const ALL = "ALL";

const STATUS_FILTERS = [
  [DocumentStatus.READY, "Ready"],
  [DocumentStatus.NEEDS_REVIEW, "Needs review"],
  [DocumentStatus.PROCESSING, "Processing"],
  [DocumentStatus.UPLOADED, "Uploaded"],
  [DocumentStatus.FAILED, "Failed"],
] as const;

const filterParsers = {
  status: parseAsStringLiteral(Object.values(DocumentStatus)),
  kind: parseAsStringLiteral(Object.values(DocumentKind)),
  q: parseAsString,
};

export function DocumentsView() {
  const [filters, setFilters] = useQueryStates(filterParsers);
  const [search, setSearch] = useState(filters.q ?? "");

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = search.trim() || null;
      if (next !== (filters.q ?? null)) void setFilters({ q: next });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, filters.q, setFilters]);

  const hasFilters = Boolean(filters.status || filters.kind || filters.q);
  const activeFilters = { status: filters.status, kind: filters.kind, search: filters.q };

  const query = useInfiniteQuery({
    queryKey: queryKeys.documents.list(activeFilters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiFetch<DocumentListPage>("/api/documents", {
        query: { ...activeFilters, cursor: pageParam, limit: DOCUMENTS_PAGE_SIZE },
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    refetchInterval: refetchWhile(
      (data) => data?.pages.some((page) => page.documents.some((doc) => isInFlight(doc.status))) ?? false,
      POLL_INTERVAL_MS,
    ),
  });

  const documents = query.data?.pages.flatMap((page) => page.documents) ?? [];

  function clearFilters() {
    setSearch("");
    void setFilters({ status: null, kind: null, q: null });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by file name"
            aria-label="Search documents by file name"
            className="h-10 rounded-full pl-9"
          />
        </div>
        <Select
          value={filters.status ?? ALL}
          onValueChange={(value) => void setFilters({ status: value === ALL ? null : (value as DocumentStatus) })}
        >
          <SelectTrigger className="h-10 w-full rounded-full sm:w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {STATUS_FILTERS.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.kind ?? ALL}
          onValueChange={(value) => void setFilters({ kind: value === ALL ? null : (value as DocumentKind) })}
        >
          <SelectTrigger className="h-10 w-full rounded-full sm:w-44" aria-label="Filter by type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {Object.entries(DOCUMENT_KIND_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          title="We could not load your documents"
          onRetry={() => void query.refetch()}
        />
      ) : documents.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="No documents match"
            description="Try a different search or clear the filters."
            action={
              <Button variant="outline" className="h-10 rounded-full px-5" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <EmptyState
              icon={FileText}
              title="Your vault is empty"
              description="Upload a receipt, warranty card, lease or photo. Each file gets a fingerprint so you can prove it has not changed."
            />
            <UploadDropzone />
          </div>
        )
      ) : (
        <>
          <ul className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft" aria-live="polite">
            {documents.map((document) => (
              <DocumentRowItem key={document.id} document={document} />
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
