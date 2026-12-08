import type { Metadata } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { RemindersView } from "@/components/reminders/reminders-view";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Reminders",
};

export default function RemindersPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tracking"
        title="Reminders"
        description="Emails we will send before your warranties and return windows end."
        actions={
          <Button asChild variant="outline" className="h-10 rounded-full px-5">
            <Link href="/settings?tab=notifications">
              <Settings aria-hidden />
              Email settings
            </Link>
          </Button>
        }
      />
      <RemindersView />
    </>
  );
}
