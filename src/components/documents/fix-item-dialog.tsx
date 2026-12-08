"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ItemFormFields, itemFormSchema, toItemFormValues, toItemRequestBody, type ItemFormValues } from "@/components/items/item-form";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { DocumentItemDetails } from "./document-types";

type FixItemDialogProps = {
  item: DocumentItemDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
};

export function FixItemDialog({ item, open, onOpenChange, title = "Fix extracted details" }: FixItemDialogProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    values: toItemFormValues(item),
  });

  const save = useMutation({
    mutationFn: (values: ItemFormValues) =>
      apiFetch(`/api/items/${item.id}`, { method: "PATCH", body: toItemRequestBody(values, true) }),
    meta: { successMessage: "Details saved." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
      router.refresh();
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Correct anything we read wrongly. Warranty and return dates, and your reminders, update from these values.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="space-y-4" noValidate>
          <ItemFormFields form={form} confidence={item.fieldsConfidence} />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" disabled={save.isPending} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-10 rounded-full px-5" disabled={save.isPending}>
              {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Save details
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
