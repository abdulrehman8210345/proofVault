import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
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
          <Button asChild className="h-10 rounded-full px-5">
            <Link href="/vault/new">
              <Plus aria-hidden />
              Add item
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <ItemsView />
      </Suspense>
    </>
  );
}
