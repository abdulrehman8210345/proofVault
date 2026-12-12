"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ListSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import type { ReminderType } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { daysBetween, parseCalendarDate, startOfTodayLocal } from "@/lib/deadlines";
import { formatDate, pluralize } from "@/lib/format";
import { REMINDER_TYPE_LABELS } from "@/lib/labels";
import { queryKeys } from "@/lib/query/query-keys";

type ReminderRow = {
  id: string;
  type: ReminderType;
  remindAt: string;
  item: { id: string; name: string; warrantyEndsAt: string | null; returnDeadline: string | null } | null;
  case: { id: string; title: string } | null;
};

const GROUPS = [
  { key: "due", title: "Sending soon", maxDays: 0 },
  { key: "week", title: "This week", maxDays: 7 },
  { key: "month", title: "This month", maxDays: 30 },
  { key: "later", title: "Later", maxDays: Number.POSITIVE_INFINITY },
] as const;

function deadlineOf(reminder: ReminderRow): string | null {
  if (reminder.type === "WARRANTY_EXPIRY") return reminder.item?.warrantyEndsAt ?? null;
  if (reminder.type === "RETURN_DEADLINE") return reminder.item?.returnDeadline ?? null;
  return null;
}

function daysUntil(isoDate: string): number {
  const date = parseCalendarDate(isoDate.slice(0, 10));
  return date ? daysBetween(startOfTodayLocal(), date) : 0;
}

function relativeDay(days: number): string {
  if (days < 0) return "Sending soon";
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

function ReminderItem({ reminder, onCancel }: { reminder: ReminderRow; onCancel: () => void }) {
  const subject = reminder.item ?? reminder.case;
  const subjectName = reminder.item?.name ?? reminder.case?.title ?? "Deleted item";
  const href = reminder.item ? `/vault/${reminder.item.id}` : reminder.case ? `/cases/${reminder.case.id}` : null;
  const deadline = deadlineOf(reminder);
  const leadDays = deadline
    ? Math.round(
        (new Date(deadline.slice(0, 10)).getTime() - new Date(reminder.remindAt.slice(0, 10)).getTime()) / 86_400_000,
      )
    : null;

  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal">
        <Bell className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium break-words sm:truncate">
          {REMINDER_TYPE_LABELS[reminder.type]} ·{" "}
          {href && subject ? (
            <Link href={href} className="hover:text-teal">
              {subjectName}
            </Link>
          ) : (
            subjectName
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          Email on {formatDate(reminder.remindAt)}
          {deadline && leadDays !== null ? ` · ${pluralize(leadDays, "day")} before ${formatDate(deadline)}` : ""}
        </p>
      </div>
      <div className="hidden sm:block">
        <span className="text-sm text-muted-foreground">{relativeDay(daysUntil(reminder.remindAt))}</span>
      </div>
      <Button variant="ghost" size="sm" className="rounded-full" onClick={onCancel} aria-label={`Cancel reminder for ${subjectName}`}>
        <BellOff aria-hidden />
        Cancel
      </Button>
    </li>
  );
}

export function RemindersView() {
  const queryClient = useQueryClient();
  const [cancelling, setCancelling] = useState<ReminderRow | null>(null);

  const query = useQuery({
    queryKey: queryKeys.reminders.upcoming(),
    queryFn: ({ signal }) => apiFetch<{ reminders: ReminderRow[] }>("/api/reminders", { signal }),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/reminders/${id}`, { method: "DELETE" }),
    meta: { successMessage: "Reminder cancelled." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.reminders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all });
    },
  });

  if (query.isPending) return <ListSkeleton rows={5} />;
  if (query.isError) {
    return <ErrorState error={query.error} title="We could not load your reminders" onRetry={() => void query.refetch()} />;
  }

  const reminders = query.data.reminders;
  if (reminders.length === 0) {
    return (
      <EmptyState
        icon={BellOff}
        title="No reminders scheduled"
        description="Reminders are created automatically when an item has a warranty end or return deadline in the future."
        action={
          <Button asChild variant="outline" className="h-10 rounded-full px-5">
            <Link href="/vault">Go to your items</Link>
          </Button>
        }
      />
    );
  }

  const grouped = GROUPS.map((group, index) => {
    const previousMax = index === 0 ? Number.NEGATIVE_INFINITY : GROUPS[index - 1].maxDays;
    return {
      ...group,
      reminders: reminders.filter((reminder) => {
        const days = daysUntil(reminder.remindAt);
        return days > previousMax && days <= group.maxDays;
      }),
    };
  }).filter((group) => group.reminders.length > 0);

  return (
    <div className="space-y-8">
      {grouped.map((group) => (
        <section key={group.key} className="space-y-3" aria-labelledby={`reminders-${group.key}`}>
          <h2 id={`reminders-${group.key}`} className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">
            {group.title}
          </h2>
          <ul className="divide-y divide-teal/10 overflow-hidden rounded-2xl border border-teal/15 bg-card shadow-soft">
            {group.reminders.map((reminder) => (
              <ReminderItem key={reminder.id} reminder={reminder} onCancel={() => setCancelling(reminder)} />
            ))}
          </ul>
        </section>
      ))}

      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this reminder?"
        description="We will not email you about this deadline. Other reminders for the item are not affected."
        confirmLabel="Cancel reminder"
        cancelLabel="Keep it"
        destructive
        onConfirm={() => (cancelling ? cancel.mutateAsync(cancelling.id) : undefined)}
      />
    </div>
  );
}
