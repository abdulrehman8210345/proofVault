import { FileText, Image as ImageIcon, Mail } from "lucide-react";
import Link from "next/link";

import { Panel, PanelEmpty, PanelHeader, PanelList } from "@/components/app/panel";
import { DocumentStatusBadge } from "@/components/shared/status-badge";
import { DocumentKind } from "@/generated/prisma/enums";
import { formatBytes, formatTimestampDate } from "@/lib/format";
import { DOCUMENT_KIND_LABELS } from "@/lib/labels";
import type { DashboardData } from "@/server/modules/dashboard/dashboard.service";

function kindIcon(kind: DocumentKind) {
  if (kind === DocumentKind.PHOTO) return ImageIcon;
  if (kind === DocumentKind.EMAIL) return Mail;
  return FileText;
}

export function RecentDocumentsPanel({
  documents,
  timeZone,
}: {
  documents: DashboardData["recentDocuments"];
  timeZone: string;
}) {
  return (
    <Panel>
      <PanelHeader title="Recent documents" description="The latest files you added." href="/documents" />
      {documents.length === 0 ? (
        <PanelEmpty
          icon={FileText}
          title="No documents yet"
          text="Upload a receipt, warranty card or photo and it will appear here once it has been read."
        />
      ) : (
        <PanelList>
          {documents.map((document) => {
            const Icon = kindIcon(document.kind);

            return (
              <li key={document.id}>
                <Link
                  href={`/documents/${document.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-lime/20"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal/10 text-teal">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{document.originalFilename}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {DOCUMENT_KIND_LABELS[document.kind]} · {formatBytes(document.sizeBytes)} ·{" "}
                      {formatTimestampDate(document.createdAt, timeZone)}
                      {document.item ? ` · ${document.item.name}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0">
                    <DocumentStatusBadge status={document.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </PanelList>
      )}
    </Panel>
  );
}
