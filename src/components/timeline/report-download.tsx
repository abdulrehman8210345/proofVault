"use client";

import { useMutation } from "@tanstack/react-query";
import { FileDown, LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/api/client";

async function downloadReport(subject: { itemId?: string; caseId?: string }) {
  const params = new URLSearchParams();
  if (subject.itemId) params.set("itemId", subject.itemId);
  if (subject.caseId) params.set("caseId", subject.caseId);

  const response = await fetch(`/api/evidence/report?${params.toString()}`);
  if (!response.ok) throw await toApiError(response);

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? "evidence-report.pdf";
  const url = URL.createObjectURL(await response.blob());

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type ReportDownloadButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  itemId?: string;
  caseId?: string;
  label?: string;
};

export function ReportDownloadButton({ itemId, caseId, label = "Evidence report", ...props }: ReportDownloadButtonProps) {
  const download = useMutation({
    mutationFn: () => downloadReport({ itemId, caseId }),
    meta: { successMessage: "Evidence report downloaded." },
  });

  return (
    <Button
      variant="outline"
      className="h-10 rounded-full px-5"
      disabled={download.isPending || (!itemId && !caseId)}
      onClick={() => download.mutate()}
      {...props}
    >
      {download.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : <FileDown aria-hidden />}
      {label}
    </Button>
  );
}
