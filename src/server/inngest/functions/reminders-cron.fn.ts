import "server-only";

import { findDueReminderIds } from "@/server/modules/reminders/reminders.service";

import { inngest } from "../client";
import { reminderDue } from "../events";

export const remindersCron = inngest.createFunction(
  {
    id: "reminders-cron",
    triggers: [{ cron: "0 8 * * *" }],
    concurrency: { limit: 1 },
  },
  async ({ step }) => {
    const reminderIds = await step.run("find-due-reminders", () => findDueReminderIds());
    if (reminderIds.length === 0) return { dueCount: 0 };

    const day = new Date().toISOString().slice(0, 10);
    await step.sendEvent(
      "fan-out-reminders",
      reminderIds.map((reminderId) =>
        reminderDue.create({ reminderId }, { id: `reminder-due-${reminderId}-${day}` }),
      ),
    );

    return { dueCount: reminderIds.length };
  },
);
