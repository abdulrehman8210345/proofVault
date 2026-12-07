import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ListSkeleton } from "@/components/shared/skeletons";
import { TimelineView } from "@/components/timeline/timeline-view";

export const metadata: Metadata = {
  title: "Timeline",
};

export default function TimelinePage() {
  return (
    <>
      <PageHeader
        eyebrow="Evidence"
        title="Timeline"
        description="A tamper-evident record of everything that happened in your vault."
      />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <TimelineView />
      </Suspense>
    </>
  );
}
