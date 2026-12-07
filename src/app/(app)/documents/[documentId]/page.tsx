import type { Metadata } from "next";
import { Suspense } from "react";

import { DocumentDetailView } from "@/components/documents/document-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Document",
};

async function DocumentContent({ params }: PageProps<"/documents/[documentId]">) {
  const { documentId } = await params;
  return <DocumentDetailView documentId={documentId} />;
}

export default function DocumentPage(props: PageProps<"/documents/[documentId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60dvh]" />}>
      <DocumentContent {...props} />
    </Suspense>
  );
}
