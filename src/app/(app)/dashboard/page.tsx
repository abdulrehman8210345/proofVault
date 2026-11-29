import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your warranties, documents and open claims at a glance."
      />
      <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        Nothing here yet. Uploaded documents and upcoming deadlines will appear here.
      </div>
    </>
  );
}
