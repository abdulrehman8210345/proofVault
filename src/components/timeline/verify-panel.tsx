"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { queryKeys } from "@/lib/query/query-keys";

import type { ChainStatus } from "./timeline-types";

const POLL_INTERVAL_MS = 2000;
const GIVE_UP_AFTER_MS = 60_000;

const BREAK_REASONS: Record<string, string> = {
  SEQUENCE_GAP: "an event is missing from the sequence",
  PREV_HASH_MISMATCH: "an event no longer links to the one before it",
  PAYLOAD_HASH_MISMATCH: "an event's recorded details were changed",
  EVENT_HASH_MISMATCH: "an event's fingerprint does not match its contents",
  INVALID_SIGNATURE: "an event's signature is not valid",
};

export function VerifyPanel() {
  const queryClient = useQueryClient();
  const [waitingSince, setWaitingSince] = useState<number | null>(null);

  const status = useQuery({
    queryKey: queryKeys.evidence.verification(),
    queryFn: async ({ signal }) =>
      (await apiFetch<{ verification: ChainStatus }>("/api/evidence/verify", { signal })).verification,
    refetchInterval: waitingSince === null ? false : POLL_INTERVAL_MS,
  });

  const verifiedAtMs = status.data ? new Date(status.data.verifiedAt).getTime() : 0;
  const waiting = waitingSince !== null && verifiedAtMs < waitingSince;
  const finished = waitingSince !== null && !waiting;

  const finishedResult = status.data;

  useEffect(() => {
    if (!finished || !finishedResult) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.evidence.timeline() });
    if (finishedResult.ok) {
      toast.success(`No changes found. Every event up to number ${finishedResult.verifiedUpToSeq} is intact.`);
    } else {
      toast.error(`A problem was found at event ${finishedResult.brokenAtSeq}.`);
    }
    const clear = setTimeout(() => setWaitingSince(null), 0);
    return () => clearTimeout(clear);
  }, [finished, finishedResult, queryClient]);

  useEffect(() => {
    if (!waiting) return;
    const giveUp = setTimeout(() => {
      setWaitingSince(null);
      toast.error("Verification is taking longer than expected. Check back in a moment.");
    }, GIVE_UP_AFTER_MS);
    return () => clearTimeout(giveUp);
  }, [waiting]);

  const verify = useMutation({
    mutationFn: () => apiFetch("/api/evidence/verify", { method: "POST" }),
    onMutate: () => setWaitingSince(Date.now() - 1000),
    onError: () => setWaitingSince(null),
  });

  const result = status.data;
  const Icon = !result ? ShieldQuestion : result.ok ? ShieldCheck : ShieldAlert;
  const tone = !result ? "bg-muted text-muted-foreground" : result.ok ? "bg-lime/50 text-lime-ink" : "bg-destructive/10 text-destructive";

  return (
    <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-4">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="space-y-1" role="status">
          {status.isPending ? (
            <p className="text-sm text-muted-foreground">Checking your timeline status</p>
          ) : !result ? (
            <>
              <p className="font-medium">Not verified yet</p>
              <p className="text-sm text-muted-foreground">
                Every event is chained to the one before it. Verify to prove nothing has been altered.
              </p>
            </>
          ) : result.ok ? (
            <>
              <p className="font-medium">No changes found</p>
              <p className="text-sm text-muted-foreground">
                Verified {formatDateTime(result.verifiedAt)}. Every event up to number {result.verifiedUpToSeq} is intact.
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-destructive">A problem was found at event {result.brokenAtSeq}</p>
              <p className="text-sm text-muted-foreground">
                {BREAK_REASONS[result.reason ?? ""] ?? "The chain could not be confirmed"}. Events before it are intact.
              </p>
            </>
          )}
        </div>
      </div>
      <Button className="h-10 shrink-0 rounded-full px-5" disabled={waiting || verify.isPending} onClick={() => verify.mutate()}>
        {waiting || verify.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
        {waiting ? "Verifying" : "Verify integrity"}
      </Button>
    </Panel>
  );
}
