"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import type { ItemListPage } from "@/components/items/item-types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { DocumentDetail } from "./document-types";

const NO_ITEM = "none";

export function LinkItem({ document }: { document: DocumentDetail }) {
  const queryClient = useQueryClient();

  const items = useQuery({
    queryKey: queryKeys.items.list({ picker: true }),
    queryFn: ({ signal }) =>
      apiFetch<ItemListPage>("/api/items", { query: { limit: 100 }, signal }),
  });

  const update = useMutation({
    mutationFn: (itemId: string | null) =>
      apiFetch(`/api/documents/${document.id}`, {
        method: "PATCH",
        body: { itemId },
      }),
    meta: { successMessage: "Linked item updated." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
    },
  });

  if (document.kind === "PHOTO") return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">
        Linked item
      </span>
      <Select
        value={document.item?.id ?? NO_ITEM}
        disabled={update.isPending || items.isPending}
        onValueChange={(value) =>
          update.mutate(value === NO_ITEM ? null : value)
        }
      >
        <SelectTrigger
          className="h-9 w-64 rounded-full"
          aria-label="Linked item"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_ITEM}>Not linked to an item</SelectItem>
          {(items.data?.items ?? []).map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {document.item ? (
        <Link
          href={`/vault/${document.item.id}`}
          className="text-sm text-teal underline-offset-4 hover:underline"
        >
          Open item
        </Link>
      ) : null}
    </div>
  );
}
