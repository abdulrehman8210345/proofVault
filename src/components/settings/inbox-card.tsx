"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Inbox, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { SettingsProfile } from "./settings-types";

export function InboxCard({ profile }: { profile: SettingsProfile }) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const address = profile.inboxAddress;

  const rotate = useMutation({
    mutationFn: () => apiFetch<{ address: string | null }>("/api/me/inbox", { method: "POST" }),
    meta: { successMessage: "New address created. The old one no longer works." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });

  async function copy() {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the address and copy it by hand.");
    }
  }

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
          <Inbox className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="text-base font-medium">Your personal inbox</h2>
          <p className="text-sm text-muted-foreground">
            Forward purchase emails and warranty confirmations to this address. Each email and its attachments become
            documents in your vault.
          </p>
        </div>
      </div>

      {address ? (
        <>
          <div className="flex flex-col gap-2 rounded-xl border border-teal/15 bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="font-mono text-sm break-all" data-testid="inbox-address">
              {address}
            </code>
            <Button variant="outline" size="sm" className="shrink-0 rounded-full" onClick={() => void copy()}>
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Keep this address private. Anyone who has it can add documents to your vault.
            </p>
            <Button variant="ghost" size="sm" className="rounded-full" onClick={() => setConfirming(true)}>
              <RefreshCw aria-hidden />
              Get a new address
            </Button>
          </div>
        </>
      ) : (
        <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          Email forwarding is not switched on for this app yet. You can still upload .eml files from the Upload button.
        </p>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Get a new inbox address?"
        description="Your current address stops working immediately. Update any forwarding rules you set up with the old one."
        confirmLabel="Get a new address"
        onConfirm={() => rotate.mutateAsync()}
      />
    </Panel>
  );
}
