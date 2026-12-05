import "server-only";

import { sendReminderEmail } from "@/server/modules/reminders/reminders.email";
import {
  markReminderSent,
  prepareReminderEmail,
} from "@/server/modules/reminders/reminders.service";

import { inngest } from "../client";
import { reminderDue } from "../events";

export const sendReminder = inngest.createFunction(
  {
    id: "send-reminder",
    triggers: [reminderDue],
    concurrency: { limit: 5 },
    retries: 3,
  },
  async ({ event, step }) => {
    const { reminderId } = event.data;

    const prepared = await step.run("prepare", () => prepareReminderEmail(reminderId));
    if (!prepared.send) return { reminderId, skipped: prepared.reason };

    const sent = await step.run("send-email", () => sendReminderEmail(prepared.email));
    await step.run("mark-sent", () => markReminderSent(reminderId));

    return { reminderId, skipped: null, messageId: sent.messageId };
  },
);
