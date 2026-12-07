"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormField, formFieldDescribedBy } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";
import { parseCalendarDate } from "@/lib/deadlines";
import { parseAmountToMinorUnits } from "@/lib/money";
import { queryKeys } from "@/lib/query/query-keys";

import type { DocumentItemDetails } from "./document-types";

const optionalWholeNumber = (max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max), {
      message: `Enter a whole number from 1 to ${max}.`,
    });

const formSchema = z.object({
  name: z.string().trim().min(1, "Give the item a name.").max(200),
  brand: z.string().trim().max(100),
  model: z.string().trim().max(100),
  serialNumber: z.string().trim().max(100),
  merchant: z.string().trim().max(200),
  purchaseDate: z
    .string()
    .trim()
    .refine((value) => value === "" || parseCalendarDate(value) !== null, "Use a real date as YYYY-MM-DD."),
  price: z
    .string()
    .trim()
    .refine((value) => value === "" || parseAmountToMinorUnits(value) !== null, "Enter an amount like 129.99."),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter code like USD."),
  warrantyMonths: optionalWholeNumber(600),
  returnWindowDays: optionalWholeNumber(3650),
  notes: z.string().trim().max(2000),
});

type FormValues = z.infer<typeof formSchema>;

function toFormValues(item: DocumentItemDetails): FormValues {
  return {
    name: item.name,
    brand: item.brand ?? "",
    model: item.model ?? "",
    serialNumber: item.serialNumber ?? "",
    merchant: item.merchant ?? "",
    purchaseDate: item.purchaseDate?.slice(0, 10) ?? "",
    price: item.priceMinor === null ? "" : (item.priceMinor / 100).toFixed(2),
    currency: item.currency,
    warrantyMonths: item.warrantyMonths === null ? "" : String(item.warrantyMonths),
    returnWindowDays: item.returnWindowDays === null ? "" : String(item.returnWindowDays),
    notes: item.notes ?? "",
  };
}

function toRequestBody(values: FormValues) {
  return {
    name: values.name,
    brand: values.brand,
    model: values.model,
    serialNumber: values.serialNumber,
    merchant: values.merchant,
    notes: values.notes,
    purchaseDate: values.purchaseDate === "" ? null : values.purchaseDate,
    priceMinor: values.price === "" ? null : parseAmountToMinorUnits(values.price),
    currency: values.currency,
    warrantyMonths: values.warrantyMonths === "" ? null : Number(values.warrantyMonths),
    returnWindowDays: values.returnWindowDays === "" ? null : Number(values.returnWindowDays),
    confirmReviewed: true,
  };
}

type FixItemDialogProps = {
  item: DocumentItemDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FixItemDialog({ item, open, onOpenChange }: FixItemDialogProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: toFormValues(item),
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;

  const save = useMutation({
    mutationFn: (values: FormValues) =>
      apiFetch(`/api/items/${item.id}`, { method: "PATCH", body: toRequestBody(values) }),
    meta: { successMessage: "Details saved." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
      router.refresh();
      onOpenChange(false);
    },
  });

  function field(name: keyof FormValues) {
    return {
      id: `fix-${name}`,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": formFieldDescribedBy(`fix-${name}`, { hasError: Boolean(errors[name]), hasHint: false }),
      ...register(name),
    };
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Fix extracted details</DialogTitle>
          <DialogDescription>
            Correct anything we read wrongly. Warranty and return dates, and your reminders, update from these values.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((values) => save.mutate(values))} className="space-y-4" noValidate>
          <FormField label="Item name" htmlFor="fix-name" error={errors.name?.message} required>
            <Input {...field("name")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand" htmlFor="fix-brand" error={errors.brand?.message}>
              <Input {...field("brand")} />
            </FormField>
            <FormField label="Model" htmlFor="fix-model" error={errors.model?.message}>
              <Input {...field("model")} />
            </FormField>
            <FormField label="Serial number" htmlFor="fix-serialNumber" error={errors.serialNumber?.message}>
              <Input {...field("serialNumber")} />
            </FormField>
            <FormField label="Merchant" htmlFor="fix-merchant" error={errors.merchant?.message}>
              <Input {...field("merchant")} />
            </FormField>
            <FormField label="Purchase date" htmlFor="fix-purchaseDate" error={errors.purchaseDate?.message} hint="YYYY-MM-DD">
              <Input {...field("purchaseDate")} placeholder="2025-03-14" inputMode="numeric" />
            </FormField>
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <FormField label="Price" htmlFor="fix-price" error={errors.price?.message}>
                <Input {...field("price")} placeholder="129.99" inputMode="decimal" />
              </FormField>
              <FormField label="Currency" htmlFor="fix-currency" error={errors.currency?.message}>
                <Input {...field("currency")} maxLength={3} className="uppercase" />
              </FormField>
            </div>
            <FormField label="Warranty (months)" htmlFor="fix-warrantyMonths" error={errors.warrantyMonths?.message}>
              <Input {...field("warrantyMonths")} inputMode="numeric" />
            </FormField>
            <FormField label="Return window (days)" htmlFor="fix-returnWindowDays" error={errors.returnWindowDays?.message}>
              <Input {...field("returnWindowDays")} inputMode="numeric" />
            </FormField>
          </div>
          <FormField label="Notes" htmlFor="fix-notes" error={errors.notes?.message}>
            <Textarea {...field("notes")} rows={3} />
          </FormField>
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
