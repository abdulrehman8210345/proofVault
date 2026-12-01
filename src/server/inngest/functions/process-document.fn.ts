import "server-only";

import { NonRetriableError } from "inngest";

import { NotFoundError } from "@/server/errors";
import { beginDocumentProcessing } from "@/server/modules/documents/documents.service";

import { inngest } from "../client";
import { documentUploaded } from "../events";

export const processDocument = inngest.createFunction(
  {
    id: "process-document",
    triggers: [documentUploaded],
    concurrency: { limit: 2, key: "event.data.userId" },
    retries: 3,
  },
  async ({ event, step }) => {
    const { documentId, userId } = event.data;

    const { proceed } = await step.run("begin-processing", async () => {
      try {
        return await beginDocumentProcessing(userId, documentId);
      } catch (error) {
        if (error instanceof NotFoundError) {
          throw new NonRetriableError("Document not found");
        }
        throw error;
      }
    });

    if (!proceed) return { documentId, skipped: true };

    return { documentId, skipped: false };
  },
);
