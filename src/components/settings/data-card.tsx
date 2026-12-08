"use client";

import { useMutation } from "@tanstack/react-query";
import { Download, LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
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
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api/client";
import { ACCOUNT_DELETION_GRACE_DAYS } from "@/lib/constants";

const CONFIRM_WORD = "DELETE";

function DeleteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");

  const remove = useMutation({
    mutationFn: () => apiFetch<{ scheduledFor: string }>("/api/me/deletion", { method: "POST" }),
    onSuccess: () => {
      onOpenChange(false);
      router.replace("/account-deletion");
      router.refresh();
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (remove.isPending) return;
        onOpenChange(next);
        if (!next) setTyped("");
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            Your account is locked right away and everything is permanently deleted after {ACCOUNT_DELETION_GRACE_DAYS} days:
            documents, items, cases, claims, conversations and your evidence timeline. You can cancel at any time before then.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="delete-confirm">
            Type <span className="font-mono">{CONFIRM_WORD}</span> to confirm
          </Label>
          <Input id="delete-confirm" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
        </div>
        <DialogFooter>
          <Button variant="outline" className="h-10 rounded-full px-5" disabled={remove.isPending} onClick={() => onOpenChange(false)}>
            Keep my account
          </Button>
          <Button
            variant="destructive"
            className="h-10 rounded-full px-5"
            disabled={typed !== CONFIRM_WORD || remove.isPending}
            onClick={() => remove.mutate()}
          >
            {remove.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
            Delete my account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DataCard() {
  const [deleting, setDeleting] = useState(false);

  const requestExport = useMutation({
    mutationFn: () => apiFetch("/api/me/export", { method: "POST" }),
    meta: { successMessage: "Export started. We will email you a download link that works for 24 hours." },
  });

  return (
    <div className="space-y-6">
      <Panel className="space-y-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
            <Download className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-medium">Export your data</h2>
            <p className="text-sm text-muted-foreground">
              Get a ZIP with your items, cases, claims, timeline and every file you uploaded. We email you a secure link
              when it is ready. The link expires after 24 hours.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" className="h-10 rounded-full px-5" disabled={requestExport.isPending} onClick={() => requestExport.mutate()}>
            {requestExport.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Download aria-hidden />}
            Request export
          </Button>
        </div>
      </Panel>

      <Panel className="space-y-4 border-destructive/25 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Trash2 className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-medium">Delete account</h2>
            <p className="text-sm text-muted-foreground">
              Permanently delete your account and all your data. There is a {ACCOUNT_DELETION_GRACE_DAYS}-day grace period
              in which you can change your mind.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" className="h-10 rounded-full border-destructive/40 px-5 text-destructive" onClick={() => setDeleting(true)}>
            <Trash2 aria-hidden />
            Delete my account
          </Button>
        </div>
      </Panel>

      <DeleteDialog open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}
