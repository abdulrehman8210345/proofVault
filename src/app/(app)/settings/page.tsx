import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { SettingsView } from "@/components/settings/settings-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Account" title="Settings" description="Your profile, notifications, inbox and data." />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <SettingsView />
      </Suspense>
    </>
  );
}
