"use client";

import { Download, FileText, Image as ImageIcon, Mail, MoreHorizontal, RotateCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DocumentStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DocumentKind } from "@/generated/prisma/enums";
import { formatBytes, formatTimestampDate } from "@/lib/format";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";

import { downloadHref, useDeleteDocument, useRetryDocument } from "./document-actions";
import type { DocumentRow } from "./document-types";

function DocumentIcon({ kind }: { kind: DocumentKind }) {
  if (kind === DocumentKind.PHOTO) return <ImageIcon className="size-5" aria-hidden />;
  if (kind === DocumentKind.EMAIL) return <Mail className="size-5" aria-hidden />;
  return <FileText className="size-5" aria-hidden />;
}

export function DocumentRowItem({ document }: { document: DocumentRow }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteDocument = useDeleteDocument();
  const retry = useRetryDocument();
  const canDownload = document.status !== "PENDING_UPLOAD";

  return (
    <li className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-lime/15">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <DocumentIcon kind={document.kind} />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={`/documents/${document.id}`}
          className="block truncate font-medium after:absolute after:inset-0 hover:text-teal focus-visible:outline-none"
        >
          {document.originalFilename}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {DOCUMENT_KIND_LABELS[document.kind]} · {formatBytes(document.sizeBytes)} · {formatTimestampDate(document.createdAt)}
          {document.item ? ` · ${document.item.name}` : ""}
        </p>
        {document.status === "FAILED" && document.errorMessage ? (
          <p className="mt-0.5 truncate text-xs text-destructive">{document.errorMessage}</p>
        ) : null}
      </div>
      <div className="hidden sm:block">
        <DocumentStatusBadge status={document.status} />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative z-10 shrink-0"
            aria-label={`Actions for ${document.originalFilename}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canDownload ? (
            <DropdownMenuItem asChild>
              <a href={downloadHref(document.id)}>
                <Download aria-hidden />
                Download
              </a>
            </DropdownMenuItem>
          ) : null}
          {document.status === "FAILED" ? (
            <DropdownMenuItem disabled={retry.isPending} onSelect={() => retry.mutate(document.id)}>
              <RotateCw aria-hidden />
              Try again
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmingDelete(true)}>
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this document?"
        description={`${document.originalFilename} will be removed from your vault. Its record stays in your evidence timeline.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => deleteDocument.mutateAsync(document.id)}
      />
    </li>
  );
}
