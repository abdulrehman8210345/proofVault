import "server-only";

import { ClaimStatus } from "@/generated/prisma/enums";
import { refundClaimAllowance } from "@/server/modules/billing/billing.credits";
import { markClaimFailed } from "@/server/modules/claims/claims.repository";
import { runClaimWorkflow, type WorkflowCommand } from "@/server/modules/claims/claims.workflow";

import { inngest } from "../client";
import { claimApproved, claimDecision, claimRequested, claimRequestedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const WORKFLOW_FAILURE_REASON = "We could not assess this claim. Please try again.";

type DecisionData = {
  decision: "approve" | "reject" | "clarify" | "edit";
  answer?: string;
  editedBody?: string;
};

function toCommand(eventName: string, data: DecisionData): WorkflowCommand | null {
  if (eventName !== claimDecision.name) return { kind: "start" };

  if (data.decision === "clarify") {
    return data.answer ? { kind: "answer", answer: data.answer } : null;
  }
  if (data.decision === "edit") {
    return data.editedBody
      ? { kind: "decide", decision: "edit", editedBody: data.editedBody }
      : null;
  }
  return { kind: "decide", decision: data.decision };
}

export const runClaimGraph = inngest.createFunction(
  {
    id: "run-claim-graph",
    triggers: [claimRequested, claimDecision],
    concurrency: { limit: 1, key: "event.data.claimId" },
    retries: 3,
    onFailure: async ({ event }) => {
      const { claimId, userId } = claimRequestedSchema.parse(event.data.event.data);
      const failed = await markClaimFailed(userId, claimId, WORKFLOW_FAILURE_REASON);
      if (failed) await refundClaimAllowance(userId, claimId);
    },
  },
  async ({ event, step }) => {
    const { claimId, userId } = event.data;
    const command = toCommand(event.name, event.data as DecisionData);
    if (!command) return { claimId, skipped: true };

    const outcome = await step.run("run-graph", () =>
      nonRetriableOnClientError(() => runClaimWorkflow(userId, claimId, command)),
    );

    if (!outcome.skipped && outcome.status === ClaimStatus.APPROVED) {
      await step.sendEvent(
        "claim-approved",
        claimApproved.create({ claimId, userId }, { id: `claim-approved-${claimId}` }),
      );
    }

    return outcome;
  },
);
