"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { LoaderCircle, PackageOpen, Search, SearchX } from "lucide-react";
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useEffect, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UploadButton } from "@/components/upload/upload-button";
import { ItemStatus } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import { NewItemDialog } from "./new-item-dialog";
import { ItemRowCard } from "./item-row";
import type { ItemListPage } from "./item-types";

const SEARCH_DEBOUNCE_MS = 350;
const PAGE_SIZE = 20;
const ALL = "ALL";

const STATUS_OPTIONS = [
  [ItemStatus.ACTIVE, "Active"],
  [ItemStatus.EXPIRED, "Expired"],
  [ItemStatus.CLAIMED, "Claimed"],
  [ItemStatus.ARCHIVED, "Archived"],
] as const;

const EXPIRING_OPTIONS = [7, 30, 90] as const;

const filterParsers = {
  status: parseAsStringLiteral(Object.values(ItemStatus)),
  expiring: parseAsInteger,
  q: parseAsString,
};

export function ItemsView() {
  const [filters, setFilters] = useQueryStates(filterParsers);
  const [search, setSearch] = useState(filters.q ?? "");

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = search.trim() || null;
      if (next !== (filters.q ?? null)) void setFilters({ q: next });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, filters.q, setFilters]);

  const hasFilters = Boolean(filters.status || filters.expiring || filters.q);
  const activeFilters = {
    status: filters.status,
    expiringWithinDays: filters.expiring,
    search: filters.q,
  };

  const query = useInfiniteQuery({
    queryKey: queryKeys.items.list(activeFilters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      apiFetch<ItemListPage>("/api/items", {
        query: { ...activeFilters, cursor: pageParam, limit: PAGE_SIZE },
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  function clearFilters() {
    setSearch("");
    void setFilters({ status: null, expiring: null, q: null });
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
            placeholder="Search by name, brand or merchant"
            aria-label="Search items"
            className="h-10 rounded-full pl-9"
          />
        </div>
        <Select
          value={filters.status ?? ALL}
          onValueChange={(value) => void setFilters({ status: value === ALL ? null : (value as ItemStatus) })}
        >
          <SelectTrigger className="h-10 w-full rounded-full sm:w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Current items</SelectItem>
            {STATUS_OPTIONS.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.expiring ? String(filters.expiring) : ALL}
          onValueChange={(value) => void setFilters({ expiring: value === ALL ? null : Number(value) })}
        >
          <SelectTrigger className="h-10 w-full rounded-full sm:w-48" aria-label="Filter by deadline">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any deadline</SelectItem>
            {EXPIRING_OPTIONS.map((days) => (
              <SelectItem key={days} value={String(days)}>
                Ending within {days} days
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isPending ? (
        <ListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} title="We could not load your items" onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={SearchX}
            title="No items match"
            description="Try a different search or clear the filters."
            action={
              <Button variant="outline" className="h-10 rounded-full px-5" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={PackageOpen}
            title="No items yet"
            description="Upload a receipt and we will create the item with its warranty and return dates. You can also add one by hand."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <UploadButton label="Upload a receipt" className="h-10 rounded-full px-5" />
                <NewItemDialog
                  trigger={
                    <Button variant="outline" className="h-10 rounded-full px-5">
                      Add an item
                    </Button>
                  }
                />
              </div>
            }
          />
        )
      ) : (
        <>
          <ul
            className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft"
            aria-label="Items"
          >
            {items.map((item) => (
              <ItemRowCard key={item.id} item={item} />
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
