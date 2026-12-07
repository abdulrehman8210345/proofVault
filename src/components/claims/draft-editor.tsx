"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, LoaderCircle, Send, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";
import { MAX_LETTER_BODY_CHARACTERS } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";

import type { ClaimDetail } from "./claim-types";

const MIN_BODY_CHARACTERS = 20;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useClaimMutation<TVariables = void>(
  claimId: string,
  request: (variables: TVariables) => Promise<unknown>,
  successMessage?: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: request,
    meta: successMessage ? { successMessage } : undefined,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.detail(claimId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.all });
    },
  });
}

function ApproveDialog({
  claim,
  open,
  onOpenChange,
}: {
  claim: ClaimDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [recipient, setRecipient] = useState(claim.recipientEmail ?? "");
  const validRecipient = EMAIL_PATTERN.test(recipient.trim());

  const approve = useClaimMutation(
    claim.id,
    () =>
      apiFetch(`/api/claims/${claim.id}/decision`, {
        method: "POST",
        body: { decision: "approve", recipientEmail: recipient.trim() },
      }),
    "Approved. Your letter is being sent.",
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !approve.isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Approve and send</DialogTitle>
          <DialogDescription>
            This sends the letter once. It cannot be recalled, and a copy is kept in your vault.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="approve-recipient">Recipient email</Label>
            <Input
              id="approve-recipient"
              type="email"
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="support@example.com"
              autoFocus
            />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Subject</p>
            <p className="text-sm break-words">{claim.draftSubject}</p>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Evidence attached</p>
            {claim.documents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents are attached to this claim.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {claim.documents.map((document) => (
                  <li key={document.id} className="flex items-center gap-2">
                    <FileText className="size-4 shrink-0 text-teal" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{document.originalFilename}</span>
                    <span className="text-xs text-muted-foreground">
                      {DOCUMENT_KIND_LABELS[document.kind]} · {formatBytes(document.sizeBytes)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" className="h-10 rounded-full px-5" disabled={approve.isPending} onClick={() => onOpenChange(false)}>
            Go back
          </Button>
          <Button
            type="button"
            className="h-10 rounded-full px-5"
            disabled={!validRecipient || approve.isPending}
            onClick={() => approve.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            {approve.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            Approve and send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DraftEditor({ claim }: { claim: ClaimDetail }) {
  const original = claim.draftBody ?? "";
  const [body, setBody] = useState(original);
  const [approving, setApproving] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const dirty = body.trim() !== original.trim();
  const tooShort = body.trim().length < MIN_BODY_CHARACTERS;

  const save = useClaimMutation(
    claim.id,
    () => apiFetch(`/api/claims/${claim.id}`, { method: "PATCH", body: { body: body.trim() } }),
    "Edit saved. We are re-checking the letter.",
  );
  const discard = useClaimMutation(
    claim.id,
    () => apiFetch(`/api/claims/${claim.id}/decision`, { method: "POST", body: { decision: "reject" } }),
    "Letter discarded.",
  );

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">Review your letter</h2>
        <p className="text-sm text-muted-foreground">
          Read it carefully and edit anything that is wrong. Nothing is sent until you approve it.
        </p>
      </div>

      {claim.details.isLowConfidence ? (
        <Alert role="status">
          <TriangleAlert aria-hidden />
          <AlertTitle>The evidence is thin</AlertTitle>
          <AlertDescription>
            We had little to go on, so the letter may be missing detail. Add specifics before sending.
          </AlertDescription>
        </Alert>
      ) : null}

      {claim.details.critiqueIssues.length > 0 ? (
        <Alert role="status">
          <TriangleAlert aria-hidden />
          <AlertTitle>Check these statements</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 list-disc space-y-1.5 pl-4">
              {claim.details.critiqueIssues.map((issue) => (
                <li key={issue.statement}>
                  <span className="font-medium">&ldquo;{issue.statement}&rdquo;</span> {issue.problem}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-1.5">
        <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">Subject</p>
        <p className="text-sm font-medium break-words">{claim.draftSubject}</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="letter-body">Letter</Label>
        <Textarea
          id="letter-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={16}
          maxLength={MAX_LETTER_BODY_CHARACTERS}
          className="font-body leading-relaxed"
        />
        <p className="text-right text-xs text-muted-foreground">
          {body.length}/{MAX_LETTER_BODY_CHARACTERS}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" className="rounded-full text-muted-foreground" onClick={() => setDiscarding(true)}>
          Discard letter
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-full px-5"
              disabled={save.isPending || tooShort}
              onClick={() => save.mutate()}
            >
              {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Save edit
            </Button>
          ) : null}
          <Button type="button" className="h-10 rounded-full px-5" disabled={dirty} onClick={() => setApproving(true)}>
            <Send aria-hidden />
            Approve and send
          </Button>
        </div>
      </div>
      {dirty ? <p className="text-right text-xs text-muted-foreground">Save your edit before approving.</p> : null}

      {approving ? <ApproveDialog claim={claim} open onOpenChange={setApproving} /> : null}
      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title="Discard this letter?"
        description="The claim is closed without sending anything. Your claim allowance is not returned for a discarded letter."
        confirmLabel="Discard"
        destructive
        onConfirm={() => discard.mutateAsync()}
      />
    </Panel>
  );
}
