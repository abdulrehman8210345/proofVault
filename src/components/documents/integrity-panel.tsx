"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, LoaderCircle, ShieldCheck, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query/query-keys";

import type { DocumentDetail, VerifyResult } from "./document-types";

export function IntegrityPanel({ document }: { document: DocumentDetail }) {
  const queryClient = useQueryClient();
  const verify = useMutation({
    mutationFn: () => apiFetch<VerifyResult>(`/api/documents/${document.id}/verify`, { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(document.id) });
    },
  });

  const result = verify.data;

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Your browser fingerprinted this file before it was uploaded. Checking compares that fingerprint with the
        stored file today, so you can show it has not changed.
      </p>
      <div className="space-y-1">
        <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">SHA-256 fingerprint</p>
        <p className="font-mono text-xs break-all" data-testid="document-sha256">
          {document.sha256}
        </p>
      </div>
      <p className="flex items-center gap-2 text-sm">
        {document.hashVerifiedAt ? (
          <>
            <CircleCheck className="size-4 text-lime-ink" aria-hidden />
            Last confirmed {formatDateTime(document.hashVerifiedAt)}
          </>
        ) : (
          <>
            <TriangleAlert className="size-4 text-amber-700" aria-hidden />
            Not confirmed against storage yet
          </>
        )}
      </p>
      <Button
        className="h-10 rounded-full px-5"
        disabled={verify.isPending || document.status === "PENDING_UPLOAD"}
        onClick={() => verify.mutate()}
      >
        {verify.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
        Check file now
      </Button>
      {result ? (
        <div
          role="status"
          className={
            result.matches
              ? "rounded-xl bg-lime/30 px-4 py-3 text-sm"
              : "rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          }
        >
          {result.matches
            ? `Match. The stored file still has the original fingerprint (checked ${formatDateTime(result.checkedAt)}).`
            : "Mismatch. The stored file no longer matches its original fingerprint. Do not rely on it as evidence."}
        </div>
      ) : null}
    </div>
  );
}
