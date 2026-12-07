import { Bell } from "lucide-react";

import { Panel, PanelEmpty, PanelHeader, PanelList } from "@/components/app/panel";
import { formatDate } from "@/lib/format";
import { REMINDER_TYPE_LABELS } from "@/lib/labels";
import type { ReminderType } from "@/generated/prisma/enums";
import type { DashboardData } from "@/server/modules/dashboard/dashboard.service";

export function RemindersPanel({ reminders }: { reminders: DashboardData["reminders"] }) {
  return (
    <Panel>
      <PanelHeader title="Next reminders" href="/reminders" />
      {reminders.length === 0 ? (
        <PanelEmpty
          icon={Bell}
          title="No reminders scheduled"
          text="We email you 30, 7 and 1 day before a deadline."
        />
      ) : (
        <PanelList>
          {reminders.map((reminder) => (
            <li key={reminder.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{reminder.itemName ?? "Reminder"}</span>
                <span className="block text-sm text-muted-foreground">
                  {REMINDER_TYPE_LABELS[reminder.type as ReminderType]}
                </span>
              </span>
              <span className="shrink-0 font-mono text-xs text-teal/75">{formatDate(reminder.remindAt)}</span>
            </li>
          ))}
        </PanelList>
      )}
    </Panel>
  );
}
