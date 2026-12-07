import type { Metadata } from "next";
import { Suspense } from "react";

import { DocumentsView } from "@/components/documents/documents-view";
import { PageHeader } from "@/components/layout/page-header";
import { UploadButton } from "@/components/upload/upload-button";
import { ListSkeleton } from "@/components/shared/skeletons";

export const metadata: Metadata = {
  title: "Documents",
};

export default function DocumentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Vault"
        title="Documents"
        description="Everything you have uploaded, with live status as each file is read."
        actions={<UploadButton label="Upload documents" className="h-10 rounded-full px-5" />}
      />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <DocumentsView />
      </Suspense>
    </>
  );
}
