import "server-only";

import {
  beginDocumentProcessing,
  chunkAndEmbedDocument,
  classifyDocumentKind,
  extractDocumentFields,
  extractDocumentText,
  failDocumentProcessing,
  finalizeDocument,
  verifyDocumentHash,
} from "@/server/modules/documents/document-processing.service";
import { createItemsFromDocument } from "@/server/modules/items/items.service";
import { scheduleRemindersForItems } from "@/server/modules/reminders/reminders.service";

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

    const { attachmentDocumentIds } = await step.run("extract-text", () =>
      nonRetriableOnClientError(() => extractDocumentText(userId, documentId)),
    );

    if (attachmentDocumentIds.length > 0) {
      await step.sendEvent(
        "queue-attachments",
        attachmentDocumentIds.map((attachmentId) =>
          documentUploaded.create({ documentId: attachmentId, userId }),
        ),
      );
    }

    await step.run("classify", () =>
      nonRetriableOnClientError(() => classifyDocumentKind(userId, documentId)),
    );

    await step.run("extract-fields", () =>
      nonRetriableOnClientError(() => extractDocumentFields(userId, documentId)),
    );

    const { itemIds } = await step.run("upsert-item", () =>
      nonRetriableOnClientError(() => createItemsFromDocument(userId, documentId)),
    );

    await step.run("chunk-and-embed", () =>
      nonRetriableOnClientError(() => chunkAndEmbedDocument(userId, documentId)),
    );

    await step.run("schedule-reminders", () => scheduleRemindersForItems(userId, itemIds));

    const { status } = await step.run("finalize", () => finalizeDocument(userId, documentId));

    return { documentId, skipped: false, status };
  },
);
