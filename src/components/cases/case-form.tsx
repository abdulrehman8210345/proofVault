"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import { z } from "zod";

import { FormField, formFieldDescribedBy } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { parseCalendarDate } from "@/lib/deadlines";
import { parseAmountToMinorUnits } from "@/lib/money";

import { CASE_TYPE_LABELS, type CaseCore } from "./case-types";

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || parseCalendarDate(value) !== null, "Use a real date.");

export const caseFormSchema = z
  .object({
    type: z.enum(["RENTAL", "PURCHASE_DISPUTE", "GENERAL"]),
    title: z.string().trim().min(1, "Give the case a title.").max(200),
    propertyAddress: z.string().trim().max(300),
    counterpartyName: z.string().trim().max(200),
    counterpartyEmail: z.union([z.literal(""), z.email("Enter a valid email address.")]),
    leaseStart: optionalDate,
    leaseEnd: optionalDate,
    deposit: z
      .string()
      .trim()
      .refine((value) => value === "" || parseAmountToMinorUnits(value) !== null, "Enter an amount like 1200.00."),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter code like USD."),
    notes: z.string().trim().max(2000),
  })
  .refine((value) => !value.leaseStart || !value.leaseEnd || value.leaseEnd >= value.leaseStart, {
    path: ["leaseEnd"],
    message: "The lease cannot end before it starts.",
  });

export type CaseFormValues = z.infer<typeof caseFormSchema>;

export const EMPTY_CASE_FORM: CaseFormValues = {
  type: "RENTAL",
  title: "",
  propertyAddress: "",
  counterpartyName: "",
  counterpartyEmail: "",
  leaseStart: "",
  leaseEnd: "",
  deposit: "",
  currency: "USD",
  notes: "",
};

export function toCaseFormValues(value: CaseCore): CaseFormValues {
  return {
    type: value.type,
    title: value.title,
    propertyAddress: value.propertyAddress ?? "",
    counterpartyName: value.counterpartyName ?? "",
    counterpartyEmail: value.counterpartyEmail ?? "",
    leaseStart: value.leaseStart?.slice(0, 10) ?? "",
    leaseEnd: value.leaseEnd?.slice(0, 10) ?? "",
    deposit: value.depositAmountMinor === null ? "" : (value.depositAmountMinor / 100).toFixed(2),
    currency: value.currency,
    notes: value.notes ?? "",
  };
}

export function toCaseRequestBody(values: CaseFormValues, includeType: boolean) {
  return {
    ...(includeType ? { type: values.type } : {}),
    title: values.title,
    propertyAddress: values.propertyAddress,
    counterpartyName: values.counterpartyName,
    counterpartyEmail: values.counterpartyEmail === "" ? null : values.counterpartyEmail,
    leaseStart: values.leaseStart === "" ? null : values.leaseStart,
    leaseEnd: values.leaseEnd === "" ? null : values.leaseEnd,
    depositAmountMinor: values.deposit === "" ? null : parseAmountToMinorUnits(values.deposit),
    currency: values.currency,
    notes: values.notes,
  };
}

export function CaseFormFields({ form, showType }: { form: UseFormReturn<CaseFormValues>; showType: boolean }) {
  const {
    control,
    register,
    formState: { errors },
  } = form;

  function field(name: keyof CaseFormValues) {
    return {
      id: `case-${name}`,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": formFieldDescribedBy(`case-${name}`, { hasError: Boolean(errors[name]), hasHint: false }),
      ...register(name),
    };
  }

  return (
    <div className="space-y-4">
      <div className={showType ? "grid gap-4 sm:grid-cols-[12rem_1fr]" : ""}>
        {showType ? (
          <FormField label="Type" htmlFor="case-type" error={errors.type?.message}>
            <Controller
              control={control}
              name="type"
              render={({ field: controlled }) => (
                <Select value={controlled.value} onValueChange={controlled.onChange}>
                  <SelectTrigger id="case-type" className="h-10 w-full rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CASE_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        ) : null}
        <FormField label="Title" htmlFor="case-title" error={errors.title?.message} required>
          <Input {...field("title")} placeholder="Flat at 12 Park Lane" />
        </FormField>
      </div>
      <FormField label="Property address" htmlFor="case-propertyAddress" error={errors.propertyAddress?.message}>
        <Input {...field("propertyAddress")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Landlord or other party" htmlFor="case-counterpartyName" error={errors.counterpartyName?.message}>
          <Input {...field("counterpartyName")} />
        </FormField>
        <FormField label="Their email" htmlFor="case-counterpartyEmail" error={errors.counterpartyEmail?.message}>
          <Input type="email" {...field("counterpartyEmail")} />
        </FormField>
        <FormField label="Lease starts" htmlFor="case-leaseStart" error={errors.leaseStart?.message}>
          <Input type="date" {...field("leaseStart")} />
        </FormField>
        <FormField label="Lease ends" htmlFor="case-leaseEnd" error={errors.leaseEnd?.message}>
          <Input type="date" {...field("leaseEnd")} />
        </FormField>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <FormField label="Deposit" htmlFor="case-deposit" error={errors.deposit?.message}>
            <Input {...field("deposit")} placeholder="1200.00" inputMode="decimal" />
          </FormField>
          <FormField label="Currency" htmlFor="case-currency" error={errors.currency?.message}>
            <Input {...field("currency")} maxLength={3} className="uppercase" />
          </FormField>
        </div>
      </div>
      <FormField label="Notes" htmlFor="case-notes" error={errors.notes?.message}>
        <Textarea {...field("notes")} rows={3} />
      </FormField>
    </div>
  );
}
