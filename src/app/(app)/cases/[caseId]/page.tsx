import type { Metadata } from "next";
import { Suspense } from "react";

import { CaseDetailView } from "@/components/cases/case-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Case",
};

async function CaseContent({ params }: PageProps<"/cases/[caseId]">) {
  const { caseId } = await params;
  return <CaseDetailView caseId={caseId} />;
}

export default function CasePage(props: PageProps<"/cases/[caseId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60dvh]" />}>
      <CaseContent {...props} />
    </Suspense>
  );
}
