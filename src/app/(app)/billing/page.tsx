import type { Metadata } from "next";
import { Suspense } from "react";

import { BillingView } from "@/components/billing/billing-view";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Billing",
};

export default function BillingPage() {
  return (
    <>
      <PageHeader eyebrow="Account" title="Billing" description="Your plan, usage and purchases." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <BillingView />
      </Suspense>
    </>
  );
}
