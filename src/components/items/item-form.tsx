"use client";

import type { UseFormReturn } from "react-hook-form";
import { z } from "zod";

import { FormField, formFieldDescribedBy } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { parseCalendarDate } from "@/lib/deadlines";
import { REVIEW_CONFIDENCE_THRESHOLD } from "@/lib/constants";
import { parseAmountToMinorUnits } from "@/lib/money";

import type { DocumentItemDetails } from "@/components/documents/document-types";

const optionalWholeNumber = (max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max), {
      message: `Enter a whole number from 1 to ${max}.`,
    });

export const itemFormSchema = z.object({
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

export type ItemFormValues = z.infer<typeof itemFormSchema>;

export function toItemFormValues(item: DocumentItemDetails): ItemFormValues {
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

export function toItemRequestBody(values: ItemFormValues, confirmReviewed: boolean) {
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
    ...(confirmReviewed ? { confirmReviewed: true } : {}),
  };
}


export const EMPTY_ITEM_FORM: ItemFormValues = {
  name: "",
  brand: "",
  model: "",
  serialNumber: "",
  merchant: "",
  purchaseDate: "",
  price: "",
  currency: "USD",
  warrantyMonths: "",
  returnWindowDays: "",
  notes: "",
};

const LOW_CONFIDENCE_HINT = "We were not sure about this. Check it against the receipt.";

export function ItemFormFields({
  form,
  confidence,
}: {
  form: UseFormReturn<ItemFormValues>;
  confidence?: Record<string, number> | null;
}) {
  const lowConfidence = (key: string): boolean => {
    const value = confidence?.[key];
    return typeof value === "number" && value < REVIEW_CONFIDENCE_THRESHOLD;
  };
  const flag = (key: string) => (lowConfidence(key) ? { className: "border-amber-400 bg-amber-50/60" } : {});
  const {
    register,
    formState: { errors },
  } = form;

  function field(name: keyof ItemFormValues) {
    return {
      id: `item-${name}`,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": formFieldDescribedBy(`item-${name}`, { hasError: Boolean(errors[name]), hasHint: false }),
      ...register(name),
    };
  }

  return (
    <div className="space-y-4">
      <FormField label="Item name" htmlFor="item-name" error={errors.name?.message} required>
        <Input {...field("name")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Brand" htmlFor="item-brand" error={errors.brand?.message}>
          <Input {...field("brand")} />
        </FormField>
        <FormField label="Model" htmlFor="item-model" error={errors.model?.message}>
          <Input {...field("model")} />
        </FormField>
        <FormField label="Serial number" htmlFor="item-serialNumber" error={errors.serialNumber?.message}>
          <Input {...field("serialNumber")} />
        </FormField>
        <FormField label="Merchant" htmlFor="item-merchant" error={errors.merchant?.message} hint={lowConfidence("merchant") ? LOW_CONFIDENCE_HINT : undefined}>
          <Input {...field("merchant")} {...flag("merchant")} />
        </FormField>
        <FormField label="Purchase date" htmlFor="item-purchaseDate" error={errors.purchaseDate?.message} hint={lowConfidence("purchaseDate") ? LOW_CONFIDENCE_HINT : "YYYY-MM-DD"}>
          <Input {...field("purchaseDate")} {...flag("purchaseDate")} placeholder="2025-03-14" inputMode="numeric" />
        </FormField>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <FormField label="Price" htmlFor="item-price" error={errors.price?.message} hint={lowConfidence("totalAmount") ? LOW_CONFIDENCE_HINT : undefined}>
            <Input {...field("price")} {...flag("totalAmount")} placeholder="129.99" inputMode="decimal" />
          </FormField>
          <FormField label="Currency" htmlFor="item-currency" error={errors.currency?.message}>
            <Input {...field("currency")} maxLength={3} className="uppercase" />
          </FormField>
        </div>
        <FormField label="Warranty (months)" htmlFor="item-warrantyMonths" error={errors.warrantyMonths?.message} hint={lowConfidence("warrantyMonths") ? LOW_CONFIDENCE_HINT : undefined}>
          <Input {...field("warrantyMonths")} {...flag("warrantyMonths")} inputMode="numeric" />
        </FormField>
        <FormField label="Return window (days)" htmlFor="item-returnWindowDays" error={errors.returnWindowDays?.message}>
          <Input {...field("returnWindowDays")} inputMode="numeric" />
        </FormField>
      </div>
      <FormField label="Notes" htmlFor="item-notes" error={errors.notes?.message}>
        <Textarea {...field("notes")} rows={3} />
      </FormField>
    </div>
  );
}
