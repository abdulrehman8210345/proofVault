"use client";

import { useQuery } from "@tanstack/react-query";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import { AiUsageCard } from "./ai-usage-card";
import { DataCard } from "./data-card";
import { InboxCard } from "./inbox-card";
import { NotificationsCard } from "./notifications-card";
import { ProfileCard } from "./profile-card";
import type { SettingsProfile } from "./settings-types";

const TABS = ["profile", "notifications", "inbox", "data", "usage"] as const;

export function SettingsView() {
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("profile"));

  const query = useQuery({
    queryKey: queryKeys.me.profile(),
    queryFn: ({ signal }) => apiFetch<{ profile: SettingsProfile }>("/api/me/profile", { signal }),
  });

  if (query.isPending) {
    return <Skeleton className="h-80" aria-busy="true" aria-label="Loading" />;
  }
  if (query.isError) {
    return <ErrorState error={query.error} title="We could not load your settings" onRetry={() => void query.refetch()} />;
  }

  const { profile } = query.data;
  const hasInbox = Boolean(profile.inboxAddress);
  const activeTab = tab === "inbox" && !hasInbox ? "profile" : tab;

  return (
    <Tabs value={activeTab} onValueChange={(value) => void setTab(value as (typeof TABS)[number])} className="space-y-6">
      <TabsList className="h-auto w-full justify-start overflow-x-auto [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden">
        <TabsTrigger value="profile" className="flex-none px-3 py-1.5">Profile</TabsTrigger>
        <TabsTrigger value="notifications" className="flex-none px-3 py-1.5">Notifications</TabsTrigger>
        {hasInbox ? (
          <TabsTrigger value="inbox" className="flex-none px-3 py-1.5">Inbox</TabsTrigger>
        ) : null}
        <TabsTrigger value="data" className="flex-none px-3 py-1.5">Data and privacy</TabsTrigger>
        <TabsTrigger value="usage" className="flex-none px-3 py-1.5">AI usage</TabsTrigger>
      </TabsList>

      <div className="max-w-3xl">
        <TabsContent value="profile">
          <ProfileCard profile={profile} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsCard profile={profile} />
        </TabsContent>
        {hasInbox ? (
          <TabsContent value="inbox">
            <InboxCard profile={profile} />
          </TabsContent>
        ) : null}
        <TabsContent value="data">
          <DataCard />
        </TabsContent>
        <TabsContent value="usage">
          <AiUsageCard />
        </TabsContent>
      </div>
    </Tabs>
  );
}
