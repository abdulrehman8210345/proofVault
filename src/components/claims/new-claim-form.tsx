"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryState } from "nuqs";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { Panel } from "@/components/app/panel";
import type { ItemListPage } from "@/components/items/item-types";
import { FormField, formFieldDescribedBy } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";
import { CLAIM_TYPE_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";
import { MAX_ISSUE_DESCRIPTION_CHARACTERS, MIN_ISSUE_DESCRIPTION_CHARACTERS } from "@/lib/validators/claim.schema";

const itemClaimTypes = ["WARRANTY", "RETURN"] as const;

const formSchema = z.object({
  type: z.enum(itemClaimTypes),
  itemId: z.string().min(1, "Choose the item this claim is about."),
  issueDescription: z
    .string()
    .trim()
    .min(MIN_ISSUE_DESCRIPTION_CHARACTERS, `Describe the problem in at least ${MIN_ISSUE_DESCRIPTION_CHARACTERS} characters.`)
    .max(MAX_ISSUE_DESCRIPTION_CHARACTERS),
  recipientEmail: z.union([z.literal(""), z.email("Enter a valid email address.")]),
});

type FormValues = z.infer<typeof formSchema>;

export function NewClaimForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [presetItem] = useQueryState("itemId");
  const [presetType] = useQueryState("type");

  const items = useQuery({
    queryKey: queryKeys.items.list({ picker: true }),
    queryFn: ({ signal }) => apiFetch<ItemListPage>("/api/items", { query: { limit: 100 }, signal }),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    values: {
      type: presetType === "RETURN" ? "RETURN" : "WARRANTY",
      itemId: presetItem ?? "",
      issueDescription: "",
      recipientEmail: "",
    },
    resetOptions: { keepDirtyValues: true },
  });
  const { control, register, handleSubmit, formState } = form;
  const { errors } = formState;
  const description = useWatch({ control, name: "issueDescription" });

  const start = useMutation({
    mutationFn: (values: FormValues) =>
      apiFetch<{ id: string }>("/api/claims", {
        method: "POST",
        body: {
          type: values.type,
          itemId: values.itemId,
          issueDescription: values.issueDescription,
          ...(values.recipientEmail ? { recipientEmail: values.recipientEmail } : {}),
        },
      }),
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
      router.push(`/claims/${id}`);
    },
  });

  return (
    <Panel className="p-5 sm:p-8">
      <form onSubmit={handleSubmit((values) => start.mutate(values))} className="space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Type of claim" htmlFor="claim-type" error={errors.type?.message} required>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="claim-type" className="h-10 w-full rounded-full">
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
          <FormField label="Item" htmlFor="claim-item" error={errors.itemId?.message} required>
            <Controller
              control={control}
              name="itemId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="claim-item" className="h-10 w-full rounded-full" aria-invalid={errors.itemId ? true : undefined}>
                    <SelectValue placeholder={items.isPending ? "Loading items" : "Choose an item"} />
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
        </div>

        <FormField
          label="What went wrong?"
          htmlFor="claim-issue"
          error={errors.issueDescription?.message}
          hint={`${description.length}/${MAX_ISSUE_DESCRIPTION_CHARACTERS}`}
          required
        >
          <Textarea
            id="claim-issue"
            rows={5}
            maxLength={MAX_ISSUE_DESCRIPTION_CHARACTERS}
            placeholder="For example: the screen started flickering after three months and the shop has refused a refund."
            aria-invalid={errors.issueDescription ? true : undefined}
            aria-describedby={formFieldDescribedBy("claim-issue", { hasError: Boolean(errors.issueDescription), hasHint: true })}
            {...register("issueDescription")}
          />
        </FormField>

        <FormField
          label="Send the letter to"
          htmlFor="claim-recipient"
          error={errors.recipientEmail?.message}
          hint="The seller or manufacturer's email. You can add it later, before approving."
        >
          <Input id="claim-recipient" type="email" placeholder="support@example.com" {...register("recipientEmail")} />
        </FormField>

        <p className="rounded-xl bg-lime/20 px-4 py-3 text-sm">
          We check your documents against the warranty or return terms first, then draft a letter. Nothing is sent
          until you review and approve it. Your first claim is free; further claims use a Dispute Pack credit.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild variant="outline" className="h-10 rounded-full px-5">
            <Link href="/claims">Cancel</Link>
          </Button>
          <Button type="submit" className="h-10 rounded-full px-5" disabled={start.isPending}>
            {start.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Start claim
          </Button>
        </div>
      </form>
    </Panel>
  );
}
