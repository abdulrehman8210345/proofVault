import { MessageSquare } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Ask",
};

export default function AskPage() {
  return (
    <ComingSoon
      title="Ask"
      description="Ask questions and get answers from your own documents."
      icon={MessageSquare}
      features={[
        "Answers cite the exact document and page",
        "An honest 'not found' when the answer is not there",
        "Limit a question to one item or one case",
        "Keep and revisit your saved conversations",
      ]}
    />
  );
}
