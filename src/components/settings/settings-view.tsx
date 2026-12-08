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

  return (
    <Tabs value={tab} onValueChange={(value) => void setTab(value as (typeof TABS)[number])} className="space-y-6">
      <TabsList className="h-auto max-w-full flex-wrap justify-start">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
        <TabsTrigger value="inbox">Inbox</TabsTrigger>
        <TabsTrigger value="data">Data and privacy</TabsTrigger>
        <TabsTrigger value="usage">AI usage</TabsTrigger>
      </TabsList>

      <div className="max-w-3xl">
        <TabsContent value="profile">
          <ProfileCard profile={profile} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsCard profile={profile} />
        </TabsContent>
        <TabsContent value="inbox">
          <InboxCard profile={profile} />
        </TabsContent>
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
