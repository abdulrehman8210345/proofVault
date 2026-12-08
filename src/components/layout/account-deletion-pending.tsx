"use client";

import { useMutation } from "@tanstack/react-query";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { DEFAULT_SIGNED_IN_PATH } from "@/lib/constants";
import { formatDate } from "@/lib/format";

type AccountDeletionPendingProps = { scheduledFor: string; signOut: ReactNode };

export function AccountDeletionPending({ scheduledFor, signOut }: AccountDeletionPendingProps) {
  const router = useRouter();
  const cancel = useMutation({
    mutationFn: () => apiFetch<{ cancelled: boolean }>("/api/me/deletion", { method: "DELETE" }),
    meta: { successMessage: "Account deletion cancelled. Welcome back." },
    onSuccess: () => router.replace(DEFAULT_SIGNED_IN_PATH),
  });

  return (
    <div className="mx-auto w-full max-w-lg">
      <Panel className="space-y-5 p-8 text-center sm:p-10">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-stamp/10 text-stamp-ink">
          <Trash2 className="size-6" aria-hidden />
        </span>
        <div className="space-y-2">
          <h1 className="text-3xl">Your account is scheduled for deletion</h1>
          <p className="text-muted-foreground">
            Everything will be permanently deleted on <strong className="font-medium text-foreground">{formatDate(scheduledFor)}</strong>.
            Until then you can change your mind and keep your account exactly as it is.
          </p>
        </div>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button className="h-11 rounded-full px-6" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Keep my account
          </Button>
          {signOut}
        </div>
      </Panel>
    </div>
  );
}
