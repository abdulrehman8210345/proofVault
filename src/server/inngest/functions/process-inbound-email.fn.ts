import "server-only";

import {
  failInboundEmail,
  processEmail,
} from "@/server/modules/inbound-email/inbound-email.service";

import { inngest } from "../client";
import { documentUploaded, emailReceived, emailReceivedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const FAILURE_REASON = "The email could not be processed.";

export const processInboundEmail = inngest.createFunction(
  {
    id: "process-inbound-email",
    triggers: [emailReceived],
    concurrency: { limit: 2, key: "event.data.userId" },
    idempotency: "event.data.inboundEmailId",
    retries: 3,
    onFailure: async ({ event }) => {
      const { inboundEmailId } = emailReceivedSchema.parse(event.data.event.data);
      await failInboundEmail(inboundEmailId, FAILURE_REASON);
    },
  },
  async ({ event, step }) => {
    const { inboundEmailId, userId } = event.data;

    const { documentId } = await step.run("create-document", () =>
      nonRetriableOnClientError(() => processEmail(userId, inboundEmailId)),
    );

    if (documentId) {
      await step.sendEvent("queue-document", documentUploaded.create({ documentId, userId }));
    }

    return { inboundEmailId, documentId };
  },
);
