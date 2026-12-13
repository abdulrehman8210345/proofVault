"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import type { BillingOverview } from "@/components/billing/billing-types";
import type { ItemListPage } from "@/components/items/item-types";
import {
  FormField,
  formFieldDescribedBy,
} from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";
import { CLAIM_TYPE_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";
import {
  MAX_ISSUE_DESCRIPTION_CHARACTERS,
  MIN_ISSUE_DESCRIPTION_CHARACTERS,
} from "@/lib/validators/claim.schema";

const itemClaimTypes = ["WARRANTY", "RETURN"] as const;
const claimTypes = ["WARRANTY", "RETURN", "DEPOSIT_DISPUTE"] as const;

const formSchema = z.object({
  type: z.enum(claimTypes),
  itemId: z.string(),
  issueDescription: z
    .string()
    .trim()
    .min(
      MIN_ISSUE_DESCRIPTION_CHARACTERS,
      `Describe the problem in at least ${MIN_ISSUE_DESCRIPTION_CHARACTERS} characters.`,
    )
    .max(MAX_ISSUE_DESCRIPTION_CHARACTERS),
  recipientEmail: z.union([
    z.literal(""),
    z.email("Enter a valid email address."),
  ]),
});

type FormValues = z.infer<typeof formSchema>;

type StartClaimSheetProps = {
  trigger: ReactNode;
  itemId?: string;
  caseId?: string;
};

function emptyValues(itemId?: string, caseId?: string): FormValues {
  return {
    type: caseId ? "DEPOSIT_DISPUTE" : "WARRANTY",
    itemId: itemId ?? "",
    issueDescription: "",
    recipientEmail: "",
  };
}

export function StartClaimSheet({
  trigger,
  itemId,
  caseId,
}: StartClaimSheetProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const items = useQuery({
    queryKey: queryKeys.items.list({ picker: true }),
    queryFn: ({ signal }) =>
      apiFetch<ItemListPage>("/api/items", { query: { limit: 100 }, signal }),
    enabled: open && !itemId && !caseId,
  });

  const billing = useQuery({
    queryKey: queryKeys.billing.overview(),
    queryFn: ({ signal }) => apiFetch<BillingOverview>("/api/billing", { signal }),
    enabled: open,
  });
  const allowance = billing.data?.entitlements.claimDrafts;
  const allowanceNote = !allowance
    ? "Your first claim is free. Further claims use a Dispute Pack credit."
    : allowance.freeUsed < allowance.freeLimit
      ? "Your first claim is free. Further claims use a Dispute Pack credit."
      : allowance.credits > 0
        ? `This claim uses 1 of your ${allowance.credits} Dispute Pack ${allowance.credits === 1 ? "credit" : "credits"}.`
        : "You have used your free claim. Buy a Dispute Pack to start another.";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyValues(itemId, caseId),
  });
  const { control, register, handleSubmit, formState, reset, setError } = form;
  const { errors } = formState;
  const description = useWatch({ control, name: "issueDescription" });

  const start = useMutation({
    mutationFn: (values: FormValues) =>
      apiFetch<{ id: string }>("/api/claims", {
        method: "POST",
        body: {
          type: values.type,
          ...(caseId ? { caseId } : { itemId: values.itemId }),
          issueDescription: values.issueDescription,
          ...(values.recipientEmail
            ? { recipientEmail: values.recipientEmail }
            : {}),
        },
      }),
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
      setOpen(false);
      reset(emptyValues(itemId, caseId));
      router.push(`/claims/${id}`);
    },
  });

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (start.isPending) return;
        setOpen(next);
        if (!next) reset(emptyValues(itemId, caseId));
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <form
          onSubmit={handleSubmit((values) => {
            if (!caseId && !values.itemId) {
              setError("itemId", {
                message: "Choose the item this claim is about.",
              });
              return;
            }
            start.mutate(values);
          })}
          className="flex h-full min-h-0 flex-col"
          noValidate
        >
          <SheetHeader>
            <SheetTitle>
              {caseId ? "Start a deposit dispute" : "Start a claim"}
            </SheetTitle>
            <SheetDescription>
              {caseId
                ? "We check your lease and your confirmed photo findings, then draft a letter. Nothing is sent until you approve it."
                : "We check your documents against the warranty or return terms, then draft a letter. Nothing is sent until you approve it."}
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-2">
            {caseId ? null : (
              <FormField
                label="Type of claim"
                htmlFor="claim-type"
                error={errors.type?.message}
                required
              >
                <Controller
                  control={control}
                  name="type"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="claim-type"
                        className="h-10 w-full rounded-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {itemClaimTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {CLAIM_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            )}

            {itemId || caseId ? null : (
              <FormField
                label="Item"
                htmlFor="claim-item"
                error={errors.itemId?.message}
                required
              >
                <Controller
                  control={control}
                  name="itemId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="claim-item"
                        className="h-10 w-full rounded-full"
                        aria-invalid={errors.itemId ? true : undefined}
                      >
                        <SelectValue
                          placeholder={
                            items.isPending ? "Loading items" : "Choose an item"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {items.data?.items.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            )}

            <FormField
              label="What went wrong?"
              htmlFor="claim-issue"
              error={errors.issueDescription?.message}
              hint={`${description.length}/${MAX_ISSUE_DESCRIPTION_CHARACTERS}`}
              required
            >
              <Textarea
                id="claim-issue"
                rows={6}
                maxLength={MAX_ISSUE_DESCRIPTION_CHARACTERS}
                placeholder="For example: the screen started flickering after three months and the shop has refused a refund."
                aria-invalid={errors.issueDescription ? true : undefined}
                aria-describedby={formFieldDescribedBy("claim-issue", {
                  hasError: Boolean(errors.issueDescription),
                  hasHint: true,
                })}
                {...register("issueDescription")}
              />
            </FormField>

            <FormField
              label="Send the letter to"
              htmlFor="claim-recipient"
              error={errors.recipientEmail?.message}
              hint={
                caseId
                  ? "Filled in from the case if it has an email. You can change it before approving."
                  : "The seller or manufacturer's email. You can add it later, before approving."
              }
            >
              <Input
                id="claim-recipient"
                type="email"
                placeholder="support@example.com"
                {...register("recipientEmail")}
              />
            </FormField>

            <p className="rounded-xl bg-lime/20 px-4 py-3 text-sm">
              {allowanceNote}
            </p>
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t border-teal/10">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-full px-5"
              disabled={start.isPending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-10 rounded-full px-5"
              disabled={start.isPending}
            >
              {start.isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              Start claim
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
