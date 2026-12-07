import { CalendarClock, FileText, MessageSquare, Scale, Upload, Vault } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { StatTile } from "@/components/app/stat-tile";
import { AttentionStrip } from "@/components/dashboard/attention-strip";
import { ClaimsPanel } from "@/components/dashboard/claims-panel";
import { DeadlinesPanel } from "@/components/dashboard/deadlines-panel";
import { OnboardingPanel } from "@/components/dashboard/onboarding-panel";
import { RecentDocumentsPanel } from "@/components/dashboard/recent-documents-panel";
import { RemindersPanel } from "@/components/dashboard/reminders-panel";
import { UsagePanel } from "@/components/dashboard/usage-panel";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { pluralize } from "@/lib/format";
import { requireUserOrRedirect } from "@/server/auth/session";
import { getDashboard } from "@/server/modules/dashboard/dashboard.service";
import { findProfile } from "@/server/modules/users/users.repository";

export const metadata: Metadata = {
  title: "Dashboard",
};

const MORNING_UNTIL_HOUR = 12;
const AFTERNOON_UNTIL_HOUR = 18;

function describeMoment(timeZone: string) {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(now));
  const greeting = hour < MORNING_UNTIL_HOUR ? "Good morning" : hour < AFTERNOON_UNTIL_HOUR ? "Good afternoon" : "Good evening";
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone }).format(now);

  return { greeting, date };
}

export default async function DashboardPage() {
  const user = await requireUserOrRedirect();
  const [data, profile] = await Promise.all([getDashboard(user.id), findProfile(user.id)]);

  const { greeting, date } = describeMoment(profile?.timezone ?? "UTC");
  const firstName = (profile?.name ?? user.name)?.trim().split(/\s+/)[0];
  const isNewVault = data.counts.documents === 0 && data.counts.activeItems === 0;

  return (
    <>
      <PageHeader
        eyebrow={date}
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description={
          isNewVault
            ? "Your vault is empty. Add a first document to get started."
            : `${pluralize(data.counts.activeItems, "item")} tracked across ${pluralize(data.counts.documents, "document")}.`
        }
        actions={
          <>
            <Button asChild variant="outline" className="h-10 rounded-full px-4">
              <Link href="/ask">
                <MessageSquare aria-hidden />
                Ask a question
              </Link>
            </Button>
            <Button asChild className="h-10 rounded-full px-4">
              <Link href="/documents">
                <Upload aria-hidden />
                Upload a document
              </Link>
            </Button>
          </>
        }
      />

      <AttentionStrip attention={data.attention} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Active items" value={data.counts.activeItems} hint="Being tracked in your vault" icon={Vault} href="/vault" />
        <StatTile
          label="Expiring soon"
          value={data.counts.expiringSoon}
          hint="Deadlines in the next 30 days"
          icon={CalendarClock}
          href="/vault"
          highlight={data.counts.expiringSoon > 0}
        />
        <StatTile
          label="Documents"
          value={data.counts.documents}
          hint={`${data.entitlements.documents.used} of ${data.entitlements.documents.limit} slots used`}
          icon={FileText}
          href="/documents"
        />
        <StatTile label="Open claims" value={data.counts.openClaims} hint="Drafts and approvals in progress" icon={Scale} href="/claims" />
      </div>

      {isNewVault ? <OnboardingPanel /> : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <DeadlinesPanel deadlines={data.deadlines} />
          <RecentDocumentsPanel documents={data.recentDocuments} />
        </div>
        <div className="min-w-0 space-y-6">
          <ClaimsPanel claims={data.openClaims} />
          <UsagePanel entitlements={data.entitlements} />
          <RemindersPanel reminders={data.reminders} />
        </div>
      </div>
    </>
  );
}
