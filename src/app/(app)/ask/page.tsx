import type { Metadata } from "next";
import { Suspense } from "react";

import { AskView } from "@/components/ask/ask-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Ask",
};

export default function AskPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[calc(100dvh-8.5rem)]" />}>
      <AskView />
    </Suspense>
  );
}
