import { cleanupAbandonedUploadsFn } from "./cleanup-abandoned-uploads.fn";
import { deleteAccount } from "./delete-account.fn";
import { exportUserData } from "./export-user-data.fn";
import { processDocument } from "./process-document.fn";
import { processInboundEmail } from "./process-inbound-email.fn";
import { remindersCron } from "./reminders-cron.fn";
import { runClaimGraph } from "./run-claim-graph.fn";
import { runComparisonGraph } from "./run-comparison-graph.fn";
import { sendClaimEmailFn } from "./send-claim-email.fn";
import { sendReminder } from "./send-reminder.fn";
import { sendWelcomeEmailFn } from "./send-welcome-email.fn";
import { verifyEvidenceChain } from "./verify-evidence-chain.fn";

export const functions = [
  cleanupAbandonedUploadsFn,
  deleteAccount,
  exportUserData,
  processDocument,
  processInboundEmail,
  remindersCron,
  runClaimGraph,
  runComparisonGraph,
  sendClaimEmailFn,
  sendReminder,
  sendWelcomeEmailFn,
  verifyEvidenceChain,
];
