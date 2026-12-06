import "server-only";

import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";

import type { Prisma } from "@/generated/prisma/client";
import { ClaimStatus, Eligibility } from "@/generated/prisma/enums";
import { getClaimGraph, type ClaimGraph } from "@/server/ai/graphs/claim/claim.graph";
import type {
  ClaimStateType,
  EligibilityResult,
} from "@/server/ai/graphs/claim/claim.state";
import { NotFoundError } from "@/server/errors";

import { findClaimForUser, saveClaimAssessment } from "./claims.repository";

const GRAPH_RECURSION_LIMIT = 25;

export type ClaimWorkflowOutcome = {
  skipped: boolean;
  status: ClaimStatus;
  eligibility: Eligibility | null;
};

function formatReasoning({ reasons, missingInformation }: EligibilityResult): string {
  const lines = reasons.map((reason) => {
    const markers = reason.sources.map((source) => `[${source.marker}]`).join("");
    return `- ${reason.statement}${markers ? ` ${markers}` : ""}`;
  });

  if (missingInformation.length > 0) {
    lines.push("", "Still needed:", ...missingInformation.map((missing) => `- ${missing}`));
  }

  return lines.join("\n");
}

function statusFor(eligibility: Eligibility): ClaimStatus {
  return eligibility === Eligibility.NOT_ELIGIBLE ? ClaimStatus.NOT_ELIGIBLE : ClaimStatus.DRAFTING;
}

async function persistAssessment(
  userId: string,
  claimId: string,
  state: ClaimStateType,
): Promise<ClaimWorkflowOutcome> {
  const { eligibility, facts } = state;
  if (!eligibility) throw new Error("The claim graph finished without an eligibility verdict");

  const status = statusFor(eligibility.verdict);
  await saveClaimAssessment(userId, claimId, {
    eligibility: eligibility.verdict,
    eligibilityReasoning: formatReasoning(eligibility),
    eligibilityFacts: { facts, assessment: eligibility } as unknown as Prisma.InputJsonValue,
    status,
  });

  return { skipped: false, status, eligibility: eligibility.verdict };
}

async function invokeGraph(
  graph: ClaimGraph,
  config: Parameters<ClaimGraph["invoke"]>[1],
  input: Parameters<ClaimGraph["invoke"]>[0],
) {
  try {
    return await graph.invoke(input, config);
  } finally {
    await awaitAllCallbacks();
  }
}

export async function runClaimWorkflow(
  userId: string,
  claimId: string,
): Promise<ClaimWorkflowOutcome> {
  const claim = await findClaimForUser(userId, claimId);
  if (!claim) throw new NotFoundError();

  if (claim.status !== ClaimStatus.DRAFTING) {
    return { skipped: true, status: claim.status, eligibility: claim.eligibility };
  }

  const graph = await getClaimGraph();
  const config = {
    configurable: { thread_id: claim.graphThreadId },
    recursionLimit: GRAPH_RECURSION_LIMIT,
    runName: "claim-workflow",
    tags: ["claim", claim.type],
    metadata: { claimId },
  };

  const initialInput = {
    claimId,
    userId,
    claimType: claim.type,
    issueDescription: claim.issueDescription,
  };

  const snapshot = await graph.getState(config);
  const hasStarted = Object.keys(snapshot.values).length > 0;
  const isFinished = hasStarted && snapshot.next.length === 0;

  const finalState = isFinished
    ? snapshot.values
    : await invokeGraph(graph, config, hasStarted ? null : initialInput);

  return persistAssessment(userId, claimId, finalState);
}
