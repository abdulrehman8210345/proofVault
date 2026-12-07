"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import {
  EMPTY_ITEM_FORM,
  ItemFormFields,
  itemFormSchema,
  toItemRequestBody,
  type ItemFormValues,
} from "./item-form";

export function NewItemForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: EMPTY_ITEM_FORM,
  });

  const create = useMutation({
    mutationFn: (values: ItemFormValues) =>
      apiFetch<{ id: string }>("/api/items", { method: "POST", body: toItemRequestBody(values, false) }),
    meta: { successMessage: "Item added." },
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
      router.push(`/vault/${id}`);
      router.refresh();
    },
  });

  return (
    <Panel className="p-5 sm:p-8">
      <form onSubmit={form.handleSubmit((values) => create.mutate(values))} className="space-y-6" noValidate>
        <ItemFormFields form={form} />
        <p className="text-sm text-muted-foreground">
          Add a purchase date and a warranty length or return window and we will work out the deadlines and schedule
          reminders. You can attach receipts after saving.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild type="button" variant="outline" className="h-10 rounded-full px-5">
            <Link href="/vault">Cancel</Link>
          </Button>
          <Button type="submit" className="h-10 rounded-full px-5" disabled={create.isPending}>
            {create.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Add item
          </Button>
        </div>
      </form>
    </Panel>
  );
}
