"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Panel } from "@/components/app/panel";
import { FormField } from "@/components/shared/form-field";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiFetch } from "@/lib/api/client";
import { MAX_DISPLAY_NAME_CHARACTERS } from "@/lib/constants";
import { queryKeys } from "@/lib/query/query-keys";

import type { SettingsProfile } from "./settings-types";

function listTimeZones(current: string): string[] {
  const supported =
    typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return supported.includes(current) ? supported : [current, ...supported];
}

function initials(name: string | null, email: string): string {
  return (name?.trim() || email)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function ProfileCard({ profile }: { profile: SettingsProfile }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [name, setName] = useState(profile.name ?? "");
  const [timezone, setTimezone] = useState(profile.timezone);
  const zones = useMemo(() => listTimeZones(profile.timezone), [profile.timezone]);

  const trimmed = name.trim();
  const dirty = trimmed !== (profile.name ?? "") || timezone !== profile.timezone;

  const save = useMutation({
    mutationFn: () =>
      apiFetch("/api/me/profile", { method: "PATCH", body: { name: trimmed, timezone } }),
    meta: { successMessage: "Profile saved." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      router.refresh();
    },
  });

  return (
    <Panel className="space-y-6 p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-14">
          {profile.image ? <AvatarImage src={profile.image} alt="" /> : null}
          <AvatarFallback className="text-base">{initials(profile.name, profile.email)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-medium">{profile.name ?? "Your account"}</p>
          <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && trimmed) save.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Display name" htmlFor="profile-name" required>
            <Input
              id="profile-name"
              value={name}
              maxLength={MAX_DISPLAY_NAME_CHARACTERS}
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>
          <FormField label="Time zone" htmlFor="profile-timezone" hint="Used for reminder dates and your AI usage days.">
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger id="profile-timezone" className="h-10 w-full rounded-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {zones.map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <p className="text-xs text-muted-foreground">Your email comes from your Google account and cannot be changed here.</p>
        <div className="flex justify-end">
          <Button type="submit" className="h-10 rounded-full px-5" disabled={!dirty || !trimmed || save.isPending}>
            {save.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Save changes
          </Button>
        </div>
      </form>
    </Panel>
  );
}
