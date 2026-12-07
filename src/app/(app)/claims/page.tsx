import { Scale } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Claims",
};

export default function ClaimsPage() {
  return (
    <ComingSoon
      title="Claims"
      description="Claim letters you review and approve before anything is sent."
      icon={Scale}
      features={[
        "Start a warranty, return or deposit claim",
        "See the eligibility check and answer any question it asks",
        "Edit the draft and keep every revision",
        "Approve once, and the letter is sent a single time",
      ]}
    />
  );
}
