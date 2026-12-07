import { Bell } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/app/coming-soon";

export const metadata: Metadata = {
  title: "Reminders",
};

export default function RemindersPage() {
  return (
    <ComingSoon
      title="Reminders"
      description="Emails before a warranty or return window closes."
      icon={Bell}
      features={[
        "See every upcoming reminder",
        "Cancel a single reminder",
        "Turn reminder emails on or off in Settings",
      ]}
    />
  );
}
