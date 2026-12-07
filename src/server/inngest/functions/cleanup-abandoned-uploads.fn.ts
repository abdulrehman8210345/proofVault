import "server-only";

import { cleanupAbandonedUploads } from "@/server/modules/documents/documents.cleanup";

import { inngest } from "../client";

export const cleanupAbandonedUploadsFn = inngest.createFunction(
  {
    id: "cleanup-abandoned-uploads",
    triggers: [{ cron: "0 3 * * *" }],
    concurrency: { limit: 1 },
  },
  async ({ step }) => step.run("cleanup", () => cleanupAbandonedUploads()),
);
