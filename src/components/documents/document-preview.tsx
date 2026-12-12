import { Download, ExternalLink, FileText, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";

import { downloadHref } from "./document-actions";
import type { DocumentDetail } from "./document-types";

export function DocumentPreview({ document, page }: { document: DocumentDetail; page?: number | null }) {
  const inlineSrc = `${downloadHref(document.id)}?inline=1`;
  const pdfViewerOptions = ["toolbar=0", "navpanes=0", "scrollbar=0", "view=FitH", ...(page ? [`page=${page}`] : [])];
  const pdfSrc = `${inlineSrc}#${pdfViewerOptions.join("&")}`;
  const unavailable = document.status === "PENDING_UPLOAD";

  if (!unavailable && document.mimeType.startsWith("image/")) {
    return (
      <div className="flex max-h-[70dvh] items-center justify-center overflow-hidden rounded-2xl border border-teal/15 bg-muted/40">
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage redirect, not optimisable */}
        <img src={inlineSrc} alt={`Preview of ${document.originalFilename}`} className="max-h-[70dvh] w-full object-contain" />
      </div>
    );
  }

  if (!unavailable && document.mimeType === "application/pdf") {
    return (
      <div className="space-y-2">
        <div className="overflow-hidden rounded-2xl border border-teal/15 bg-muted/40">
          <iframe src={pdfSrc} title={`Preview of ${document.originalFilename}`} className="block h-[70dvh] w-full" />
        </div>
        <a
          href={inlineSrc}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-teal hover:underline"
        >
          <ExternalLink className="size-3.5" aria-hidden />
          Open full size in a new tab
        </a>
      </div>
    );
  }

  const Icon = document.mimeType === "message/rfc822" ? Mail : FileText;

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-teal/25 bg-card/60 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="text-sm text-muted-foreground">
        {unavailable ? "This file has not finished uploading." : "A preview is not available for this file type."}
      </p>
      {unavailable ? null : (
        <Button asChild variant="outline" className="h-10 rounded-full px-5">
          <a href={downloadHref(document.id)}>
            <Download aria-hidden />
            Download
          </a>
        </Button>
      )}
    </div>
  );
}
