import { Vault } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Vault",
};

export default function VaultPage() {
  return (
    <ComingSoon
      title="Vault"
      description="Every item you own, with its warranty and return dates."
      icon={Vault}
      features={[
        "See every item with its warranty end and return deadline",
        "Filter by status and by what expires soon",
        "Open an item to see its documents, reminders and claims",
        "Add an item by hand when you have no receipt",
      ]}
    />
  );
}
