import { History } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Timeline",
};

export default function TimelinePage() {
  return (
    <ComingSoon
      title="Timeline"
      description="A tamper-evident record of everything that happened."
      icon={History}
      features={[
        "See every upload, edit and decision in order",
        "Verify the whole chain with one click",
        "Download an evidence report as a PDF",
      ]}
    />
  );
}
