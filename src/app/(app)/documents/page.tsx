import { FileText } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Documents",
};

export default function DocumentsPage() {
  return (
    <ComingSoon
      title="Documents"
      description="Everything you have uploaded, in one place."
      icon={FileText}
      features={[
        "Drag and drop files, or take a photo on your phone",
        "Watch each file get read, with live status",
        "Open a document to check and fix what was extracted",
        "Verify a file's fingerprint or delete it",
      ]}
    />
  );
}
