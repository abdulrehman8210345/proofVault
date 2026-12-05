import "server-only";

import { sendEmail } from "@/server/integrations/email/email.service";
import {
  buildReminderSubject,
  ReminderEmail,
} from "@/server/integrations/email/templates/reminder";

import type { PreparedReminder } from "./reminders.service";

export function sendReminderEmail(reminder: PreparedReminder) {
  const { reminderId, to, ...props } = reminder;

  return sendEmail({
    to,
    subject: buildReminderSubject(props),
    template: <ReminderEmail {...props} />,
    idempotencyKey: `reminder-${reminderId}`,
  });
}
