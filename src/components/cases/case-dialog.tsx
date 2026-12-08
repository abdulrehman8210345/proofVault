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
  caseFormSchema,
  CaseFormFields,
  EMPTY_CASE_FORM,
  toCaseFormValues,
  toCaseRequestBody,
  type CaseFormValues,
} from "./case-form";
import type { CaseCore } from "./case-types";

type CaseDialogProps = { trigger: ReactNode; existing?: CaseCore };

export function CaseDialog({ trigger, existing }: CaseDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const editing = Boolean(existing);

  const form = useForm<CaseFormValues>({
    resolver: zodResolver(caseFormSchema),
    values: existing ? toCaseFormValues(existing) : EMPTY_CASE_FORM,
  });

  const save = useMutation({
    mutationFn: (values: CaseFormValues) =>
      existing
        ? apiFetch(`/api/cases/${existing.id}`, { method: "PATCH", body: toCaseRequestBody(values, false) })
        : apiFetch<{ id: string }>("/api/cases", { method: "POST", body: toCaseRequestBody(values, true) }),
    meta: { successMessage: editing ? "Case updated." : "Case created." },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.all });
      setOpen(false);
      if (!existing && result && typeof result === "object" && "id" in result) {
        form.reset(EMPTY_CASE_FORM);
        router.push(`/cases/${(result as { id: string }).id}`);
      }
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        setOpen(next);
        if (!next && !existing) form.reset(EMPTY_CASE_FORM);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit case" : "New case"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the lease details. Your rooms and photos are not affected."
              : "A case keeps the lease, rooms and move-in and move-out photos for one place together."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit((values) => save.mutate(values))} className="space-y-5" noValidate>
          <CaseFormFields form={form} showType={!editing} />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" disabled={save.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-10 rounded-full px-5" disabled={save.isPending}>
              {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              {editing ? "Save changes" : "Create case"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
