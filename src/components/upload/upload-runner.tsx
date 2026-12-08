"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { apiFetch } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/api-error";
import { queryKeys } from "@/lib/query/query-keys";
import { mimeTypeOf } from "@/lib/upload/validate-files";
import { putWithProgress } from "@/lib/upload/put-with-progress";
import { sha256Hex } from "@/lib/upload/sha256";
import { useUploadStore, type UploadEntry } from "@/stores/upload-store";

const MAX_CONCURRENT_UPLOADS = 3;
const ACTIVE_STATUSES = new Set(["hashing", "signing", "uploading", "finalizing"]);

type SignedUpload = { documentId: string; uploadUrl: string; headers: Record<string, string> };

async function runUpload(entry: UploadEntry) {
  const { setStatus, setProgress } = useUploadStore.getState();
  const { file, target, localId } = entry;

  try {
    setStatus(localId, "hashing");
    const sha256 = await sha256Hex(file);

    setStatus(localId, "signing");
    const { uploads } = await apiFetch<{ uploads: SignedUpload[] }>("/api/uploads/sign", {
      method: "POST",
      body: {
        files: [
          {
            filename: file.name,
            mimeType: mimeTypeOf(file),
            sha256,
            sizeBytes: file.size,
            ...target,
          },
        ],
      },
    });
    const signed = uploads[0];

    setStatus(localId, "uploading", { documentId: signed.documentId });
    await putWithProgress(signed.uploadUrl, signed.headers, file, (fraction) =>
      setProgress(localId, fraction),
    );

    setStatus(localId, "finalizing");
    await apiFetch("/api/uploads/complete", {
      method: "POST",
      body: { documentId: signed.documentId },
    });

    setStatus(localId, "done", { documentId: signed.documentId });
    setProgress(localId, 1);
  } catch (error) {
    setStatus(localId, "error", { error: getErrorMessage(error) });
  }
}

export function UploadRunner() {
  const queue = useUploadStore((state) => state.queue);
  const queryClient = useQueryClient();
  const router = useRouter();
  const started = useRef(new Set<string>());
  const hadActive = useRef(false);

  useEffect(() => {
    const active = queue.filter((entry) => ACTIVE_STATUSES.has(entry.status)).length;
    let slots = MAX_CONCURRENT_UPLOADS - active;

    for (const entry of queue) {
      if (slots <= 0) break;
      if (entry.status !== "queued" || started.current.has(entry.localId)) continue;

      started.current.add(entry.localId);
      slots -= 1;
      void runUpload(entry).finally(() => started.current.delete(entry.localId));
    }
  }, [queue]);

  useEffect(() => {
    const busy = queue.some(
      (entry) => entry.status === "queued" || ACTIVE_STATUSES.has(entry.status),
    );

    if (busy) {
      hadActive.current = true;
      return;
    }
    if (hadActive.current) {
      hadActive.current = false;
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cases.all });
      router.refresh();
    }
  }, [queue, queryClient, router]);

  useEffect(() => {
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      const busy = useUploadStore
        .getState()
        .queue.some((entry) => entry.status !== "done" && entry.status !== "error");
      if (busy) event.preventDefault();
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, []);

  return null;
}
