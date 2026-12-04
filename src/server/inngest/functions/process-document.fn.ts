import "server-only";

import {
  beginDocumentProcessing,
  classifyDocumentKind,
  extractDocumentFields,
  extractDocumentText,
  failDocumentProcessing,
  verifyDocumentHash,
} from "@/server/modules/documents/documents.service";

import { inngest } from "../client";
import { documentUploaded, documentUploadedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

export const processDocument = inngest.createFunction(
  {
    id: "process-document",
    triggers: [documentUploaded],
    concurrency: { limit: 2, key: "event.data.userId" },
    retries: 3,
    onFailure: async ({ event }) => {
      const { documentId, userId } = documentUploadedSchema.parse(event.data.event.data);
      await failDocumentProcessing(userId, documentId);
    },
  },
  async ({ event, step }) => {
    const { documentId, userId } = event.data;

    const { proceed } = await step.run("begin-processing", () =>
      nonRetriableOnClientError(() => beginDocumentProcessing(userId, documentId)),
    );
    if (!proceed) return { documentId, skipped: true };

    await step.run("verify-hash", () =>
      nonRetriableOnClientError(() => verifyDocumentHash(userId, documentId)),
    );

    await step.run("extract-text", () =>
      nonRetriableOnClientError(() => extractDocumentText(userId, documentId)),
    );

    await step.run("classify", () =>
      nonRetriableOnClientError(() => classifyDocumentKind(userId, documentId)),
    );

    await step.run("extract-fields", () =>
      nonRetriableOnClientError(() => extractDocumentFields(userId, documentId)),
    );

    return { documentId, skipped: false };
  },
);
