import { CreditCard } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Billing",
};

export default function BillingPage() {
  return (
    <ComingSoon
      title="Billing"
      description="Your plan, usage and purchases."
      icon={CreditCard}
      features={[
        "See your usage against each limit",
        "Buy the Dispute Pack with a secure checkout",
        "Review your purchase history",
      ]}
    />
  );
}
