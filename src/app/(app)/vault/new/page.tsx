import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { NewItemForm } from "@/components/items/new-item-form";

export const metadata: Metadata = {
  title: "Add item",
};

export default function NewItemPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Vault"
        title="Add an item"
        description="No receipt to hand? Enter what you know and we will track the deadlines."
      />
      <NewItemForm />
    </div>
  );
}
