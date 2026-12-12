"use client";

import { FileText, Upload } from "lucide-react";
import Link from "next/link";

import { Panel } from "@/components/app/panel";
import { DocumentStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";
import { useUiStore } from "@/stores/ui-store";

import type { CaseDocument } from "./case-types";

export function CaseDocuments({ caseId, title, documents }: { caseId: string; title: string; documents: CaseDocument[] }) {
  const openUploadSheet = useUiStore((state) => state.openUploadSheet);

  return (
    <Panel className="space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold">Documents</h2>
          <p className="text-sm text-muted-foreground">
            Add the lease agreement and anything else that belongs to this case. The lease is used as evidence in a
            deposit dispute letter.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 rounded-full px-5"
          onClick={() => openUploadSheet({ target: { caseId }, label: title })}
        >
          <Upload aria-hidden />
          Add documents
        </Button>
      </div>

      {documents.length === 0 ? (
        <p className="rounded-xl bg-muted/40 px-4 py-4 text-sm text-muted-foreground">
          No documents yet. Upload the lease agreement to get started.
        </p>
      ) : (
        <ul className="divide-y divide-teal/10 rounded-xl border border-teal/10">
          {documents.map((document) => (
            <li key={document.id} className="relative flex items-center gap-3 px-3 py-2.5 hover:bg-lime/15">
              <FileText className="size-4 shrink-0 text-teal" aria-hidden />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/documents/${document.id}`}
                  className="block truncate text-sm font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
                >
                  {document.originalFilename}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {DOCUMENT_KIND_LABELS[document.kind]} · {formatBytes(document.sizeBytes)}
                </p>
              </div>
              <DocumentStatusBadge status={document.status} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
