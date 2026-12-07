import type { Metadata } from "next";
import { Suspense } from "react";

import { NewClaimForm } from "@/components/claims/new-claim-form";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Start a claim",
};

export default function NewClaimPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Claims"
        title="Start a claim"
        description="Tell us what went wrong and we will check your documents and draft a letter."
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <NewClaimForm />
      </Suspense>
    </div>
  );
}
