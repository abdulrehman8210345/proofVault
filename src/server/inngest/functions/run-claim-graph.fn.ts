import "server-only";

import { markClaimFailed } from "@/server/modules/claims/claims.repository";
import { runClaimWorkflow } from "@/server/modules/claims/claims.workflow";

import { inngest } from "../client";
import { claimRequested, claimRequestedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const WORKFLOW_FAILURE_REASON = "We could not assess this claim. Please try again.";

export const runClaimGraph = inngest.createFunction(
  {
    id: "run-claim-graph",
    triggers: [claimRequested],
    concurrency: { limit: 1, key: "event.data.claimId" },
    retries: 3,
    onFailure: async ({ event }) => {
      const { claimId, userId } = claimRequestedSchema.parse(event.data.event.data);
      await markClaimFailed(userId, claimId, WORKFLOW_FAILURE_REASON);
    },
  },
  async ({ event, step }) => {
    const { claimId, userId } = event.data;

    return step.run("run-graph", () =>
      nonRetriableOnClientError(() => runClaimWorkflow(userId, claimId)),
    );
  },
);
