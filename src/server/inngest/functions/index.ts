import { processDocument } from "./process-document.fn";
import { remindersCron } from "./reminders-cron.fn";
import { sendReminder } from "./send-reminder.fn";

export const functions = [processDocument, remindersCron, sendReminder];
