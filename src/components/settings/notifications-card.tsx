"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";

import { Panel } from "@/components/app/panel";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

import type { SettingsProfile } from "./settings-types";

export function NotificationsCard({ profile }: { profile: SettingsProfile }) {
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      apiFetch("/api/me/profile", { method: "PATCH", body: { emailRemindersEnabled: enabled } }),
    onMutate: async (enabled) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.me.profile() });
      const previous = queryClient.getQueryData<{ profile: SettingsProfile }>(queryKeys.me.profile());
      queryClient.setQueryData<{ profile: SettingsProfile }>(queryKeys.me.profile(), (current) =>
        current ? { profile: { ...current.profile, emailRemindersEnabled: enabled } } : current,
      );
      return { previous };
    },
    onError: (_error, _enabled, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.me.profile(), context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reminders.all });
    },
  });

  return (
    <Panel className="space-y-5 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
            <Bell className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <Label htmlFor="email-reminders" className="text-base font-medium">
              Email reminders
            </Label>
            <p className="text-sm text-muted-foreground">
              We email you 30, 7 and 1 days before a warranty ends or a return window closes. Turning this off pauses
              every reminder email.
            </p>
          </div>
        </div>
        <Switch
          id="email-reminders"
          checked={profile.emailRemindersEnabled}
          disabled={toggle.isPending}
          onCheckedChange={(checked) => toggle.mutate(checked)}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        See what is scheduled on the{" "}
        <Link href="/reminders" className="font-medium text-teal underline-offset-4 hover:underline">
          Reminders page
        </Link>
        .
      </p>
    </Panel>
  );
}
