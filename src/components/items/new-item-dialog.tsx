"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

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
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import {
  EMPTY_ITEM_FORM,
  ItemFormFields,
  itemFormSchema,
  toItemRequestBody,
  type ItemFormValues,
} from "./item-form";

export function NewItemDialog({ trigger }: { trigger: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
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
      setOpen(false);
      form.reset(EMPTY_ITEM_FORM);
      router.push(`/vault/${id}`);
      router.refresh();
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (create.isPending) return;
        setOpen(next);
        if (!next) form.reset(EMPTY_ITEM_FORM);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add an item</DialogTitle>
          <DialogDescription>
            No receipt to hand? Enter what you know. With a purchase date and a warranty or return window we work out
            the deadlines and schedule reminders.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit((values) => create.mutate(values))} className="space-y-5" noValidate>
          <ItemFormFields form={form} />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" disabled={create.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-10 rounded-full px-5" disabled={create.isPending}>
              {create.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Add item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
