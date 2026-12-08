import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { CaseDialog } from "@/components/cases/case-dialog";
import { CasesView } from "@/components/cases/cases-view";
import { PageHeader } from "@/components/layout/page-header";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Cases",
};

export default function CasesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Cases"
        title="Your cases"
        description="Keep a lease, its rooms and move-in and move-out photos together."
        actions={
          <CaseDialog
            trigger={
              <Button className="h-10 rounded-full px-5">
                <Plus aria-hidden />
                New case
              </Button>
            }
          />
        }
      />
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <CasesView />
      </Suspense>
    </>
  );
}
