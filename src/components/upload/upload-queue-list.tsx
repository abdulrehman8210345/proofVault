"use client";

import { CircleCheck, CircleX, FileText, LoaderCircle, RotateCw, X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatBytes } from "@/lib/format";
import { useUploadStore, type UploadEntry, type UploadStatus } from "@/stores/upload-store";

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: "Waiting",
  hashing: "Fingerprinting",
  signing: "Preparing",
  uploading: "Uploading",
  finalizing: "Finishing",
  done: "Uploaded",
  duplicate: "Already in your vault",
  error: "Failed",
};

function QueueRow({ entry }: { entry: UploadEntry }) {
  const remove = useUploadStore((state) => state.remove);
  const retry = useUploadStore((state) => state.retry);
  const working = !["done", "duplicate", "error", "queued"].includes(entry.status);
  const removable = entry.status === "queued" || entry.status === "error" || entry.status === "done" || entry.status === "duplicate";

  return (
    <li className="space-y-2 rounded-xl border border-teal/10 bg-card px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal/10 text-teal">
          {entry.status === "done" || entry.status === "duplicate" ? (
            <CircleCheck className="size-4" aria-hidden />
          ) : entry.status === "error" ? (
            <CircleX className="size-4 text-destructive" aria-hidden />
          ) : working ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <FileText className="size-4" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{entry.file.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatBytes(entry.file.size)} · {STATUS_LABEL[entry.status]}
          </p>
        </div>
        {(entry.status === "done" || entry.status === "duplicate") && entry.documentId ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/documents/${entry.documentId}`}>Open</Link>
          </Button>
        ) : null}
        {entry.status === "error" ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Retry ${entry.file.name}`}
            onClick={() => retry(entry.localId)}
          >
            <RotateCw />
          </Button>
        ) : null}
        {removable ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${entry.file.name}`}
            onClick={() => remove(entry.localId)}
          >
            <X />
          </Button>
        ) : null}
      </div>
      {entry.status === "uploading" ? (
        <Progress
          value={Math.round(entry.progress * 100)}
          className="h-1.5"
          aria-label={`Uploading ${entry.file.name}`}
        />
      ) : null}
      {entry.status === "error" && entry.error ? (
        <p role="alert" className="text-xs text-destructive">
          {entry.error}
        </p>
      ) : null}
    </li>
  );
}

export function UploadQueueList() {
  const queue = useUploadStore((state) => state.queue);
  if (queue.length === 0) return null;

  return (
    <ul className="space-y-2" aria-live="polite">
      {queue.map((entry) => (
        <QueueRow key={entry.localId} entry={entry} />
      ))}
    </ul>
  );
}
