import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { NewItemDialog } from "@/components/items/new-item-dialog";
import { ItemsView } from "@/components/items/items-view";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Vault",
};

export default function VaultPage() {
  return (
    <>
      <PageHeader
        eyebrow="Vault"
        title="Your items"
        description="Everything you own, with its warranty end and return deadline."
        actions={
          <NewItemDialog
            trigger={
              <Button className="h-10 rounded-full px-5">
                <Plus aria-hidden />
                Add item
              </Button>
            }
          />
        }
      />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <ItemsView />
      </Suspense>
    </>
  );
}
