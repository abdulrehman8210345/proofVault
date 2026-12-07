import { processDocument } from "./process-document.fn";
import { processInboundEmail } from "./process-inbound-email.fn";
import { remindersCron } from "./reminders-cron.fn";
import { runClaimGraph } from "./run-claim-graph.fn";
import { runComparisonGraph } from "./run-comparison-graph.fn";
import { sendClaimEmailFn } from "./send-claim-email.fn";
import { sendReminder } from "./send-reminder.fn";

export const functions = [
  processDocument,
  processInboundEmail,
  remindersCron,
  runClaimGraph,
  runComparisonGraph,
  sendClaimEmailFn,
  sendReminder,
];
