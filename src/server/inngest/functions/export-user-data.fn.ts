import "server-only";

import { deleteObject } from "@/server/integrations/storage";
import { buildUserExport } from "@/server/modules/users/users.export";
import { sendDataExportEmail } from "@/server/modules/users/users.notifications";

import { inngest } from "../client";
import { userExportRequested } from "../events";

export const exportUserData = inngest.createFunction(
  {
    id: "export-user-data",
    triggers: [userExportRequested],
    concurrency: { limit: 1, key: "event.data.userId" },
    retries: 2,
  },
  async ({ event, step }) => {
    const { userId, exportId } = event.data;

    const summary = await step.run("build-zip", () => buildUserExport(userId, exportId));
    await step.run("send-email", () => sendDataExportEmail(userId, summary.key));

    await step.sleep("wait-for-link-expiry", "24h");
    await step.run("delete-zip", () => deleteObject(summary.key));

    return { fileCount: summary.fileCount, missingFiles: summary.missingFiles.length };
  },
);
