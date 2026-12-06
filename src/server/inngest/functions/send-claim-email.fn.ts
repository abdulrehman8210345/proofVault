import "server-only";

import {
  prepareClaimLetter,
  recordClaimSent,
  sendClaimEmail,
} from "@/server/modules/claims/claims.delivery";
import { setClaimFailureReason } from "@/server/modules/claims/claims.repository";

import { inngest } from "../client";
import { claimApproved, claimApprovedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const SEND_FAILURE_REASON = "We could not send your claim email. Please try again.";

export const sendClaimEmailFn = inngest.createFunction(
  {
    id: "send-claim-email",
    triggers: [claimApproved],
    concurrency: { limit: 1, key: "event.data.claimId" },
    idempotency: "event.data.claimId",
    retries: 3,
    onFailure: async ({ event }) => {
      const { claimId, userId } = claimApprovedSchema.parse(event.data.event.data);
      await setClaimFailureReason(userId, claimId, SEND_FAILURE_REASON);
    },
  },
  async ({ event, step }) => {
    const { claimId, userId } = event.data;

    const letter = await step.run("prepare-letter", () =>
      nonRetriableOnClientError(() => prepareClaimLetter(userId, claimId)),
    );

    const sent = await step.run("send-email", () =>
      nonRetriableOnClientError(() => sendClaimEmail(userId, claimId)),
    );

    const marked = await step.run("mark-sent", () => recordClaimSent(userId, claimId, sent.messageId));

    return { claimId, letterDocumentId: letter.documentId, messageId: sent.messageId, marked };
  },
);
