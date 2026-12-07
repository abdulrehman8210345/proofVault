import { FolderOpen } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Cases",
};

export default function CasesPage() {
  return (
    <ComingSoon
      title="Cases"
      description="Rental cases with rooms and move-in and move-out photos."
      icon={FolderOpen}
      features={[
        "Create a case for a rental and add its rooms",
        "Tag photos as move-in or move-out",
        "Compare photos room by room and review each finding",
        "Start a deposit dispute from the confirmed findings",
      ]}
    />
  );
}
