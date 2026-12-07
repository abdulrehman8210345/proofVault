import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { StartClaimSheet } from "@/components/claims/start-claim-sheet";
import { ClaimsView } from "@/components/claims/claims-view";
import { PageHeader } from "@/components/layout/page-header";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Claims",
};

export default function ClaimsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Claims"
        title="Your claims"
        description="Claim letters you review and approve before anything is sent."
        actions={
          <StartClaimSheet
            trigger={
              <Button className="h-10 rounded-full px-5">
                <Plus aria-hidden />
                Start a claim
              </Button>
            }
          />
        }
      />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <ClaimsView />
      </Suspense>
    </>
  );
}
