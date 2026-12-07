import type { Metadata } from "next";
import { Suspense } from "react";

import { ItemDetailView } from "@/components/items/item-detail-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Item",
};

async function ItemContent({ params }: PageProps<"/vault/[itemId]">) {
  const { itemId } = await params;
  return <ItemDetailView itemId={itemId} />;
}

export default function ItemPage(props: PageProps<"/vault/[itemId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[60dvh]" />}>
      <ItemContent {...props} />
    </Suspense>
  );
}
