import type { Metadata } from "next";
import { Suspense } from "react";

import { ClaimDetailView } from "@/components/claims/claim-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Claim",
};

async function ClaimContent({ params }: PageProps<"/claims/[claimId]">) {
  const { claimId } = await params;
  return <ClaimDetailView claimId={claimId} />;
}

export default function ClaimPage(props: PageProps<"/claims/[claimId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60dvh]" />}>
      <ClaimContent {...props} />
    </Suspense>
  );
}
