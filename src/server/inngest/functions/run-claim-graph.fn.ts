import "server-only";

import { markClaimFailed } from "@/server/modules/claims/claims.repository";
import { runClaimWorkflow, type WorkflowCommand } from "@/server/modules/claims/claims.workflow";

import { inngest } from "../client";
import { claimDecision, claimRequested, claimRequestedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const WORKFLOW_FAILURE_REASON = "We could not assess this claim. Please try again.";

type DecisionData = {
  decision: "approve" | "reject" | "clarify";
  answer?: string;
};

function toCommand(eventName: string, data: DecisionData): WorkflowCommand | null {
  if (eventName !== claimDecision.name) return { kind: "start" };
  if (data.decision === "clarify" && data.answer) return { kind: "resume", answer: data.answer };
  return null;
}

export const runClaimGraph = inngest.createFunction(
  {
    id: "run-claim-graph",
    triggers: [claimRequested, claimDecision],
    concurrency: { limit: 1, key: "event.data.claimId" },
    retries: 3,
    onFailure: async ({ event }) => {
      const { claimId, userId } = claimRequestedSchema.parse(event.data.event.data);
      await markClaimFailed(userId, claimId, WORKFLOW_FAILURE_REASON);
    },
  },
  async ({ event, step }) => {
    const { claimId, userId } = event.data;
    const command = toCommand(event.name, event.data as DecisionData);
    if (!command) return { claimId, skipped: true };

    return step.run("run-graph", () =>
      nonRetriableOnClientError(() => runClaimWorkflow(userId, claimId, command)),
    );
  },
);
