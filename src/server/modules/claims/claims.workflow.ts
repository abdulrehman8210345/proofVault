import "server-only";

import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import { Command } from "@langchain/langgraph";

import type { Prisma } from "@/generated/prisma/client";
import { ClaimStatus, Eligibility } from "@/generated/prisma/enums";
import type { ClarificationRequest } from "@/server/ai/graphs/claim/nodes/ask-user";
import { getClaimGraph, type ClaimGraph } from "@/server/ai/graphs/claim/claim.graph";
import type {
  ClaimStateType,
  EligibilityResult,
} from "@/server/ai/graphs/claim/claim.state";
import { NotFoundError } from "@/server/errors";

import {
  appendAiRevision,
  findClaimForUser,
  saveClaimProgress,
} from "./claims.repository";

const GRAPH_RECURSION_LIMIT = 40;

export type WorkflowCommand = { kind: "start" } | { kind: "resume"; answer: string };

export type ClaimWorkflowOutcome = {
  skipped: boolean;
  status: ClaimStatus;
  eligibility: Eligibility | null;
};

type GraphSnapshot = Awaited<ReturnType<ClaimGraph["getState"]>>;

type SnapshotView = {
  state: ClaimStateType;
  hasStarted: boolean;
  isFinished: boolean;
  pendingQuestion: string | null;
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

function viewOf(snapshot: GraphSnapshot): SnapshotView {
  const hasStarted = Object.keys(snapshot.values).length > 0;
  const interrupts = snapshot.tasks.flatMap((task) => task.interrupts);
  const request = interrupts[0]?.value as ClarificationRequest | undefined;

  return {
    state: snapshot.values as ClaimStateType,
    hasStarted,
    isFinished: hasStarted && snapshot.next.length === 0,
    pendingQuestion: request?.question ?? null,
  };
}

function statusFor(view: SnapshotView): ClaimStatus {
  if (view.pendingQuestion) return ClaimStatus.NEEDS_INPUT;
  if (view.state.explanation) return ClaimStatus.NOT_ELIGIBLE;
  return ClaimStatus.DRAFTING;
}

async function persistOutcome(
  userId: string,
  claimId: string,
  view: SnapshotView,
): Promise<ClaimWorkflowOutcome> {
  const { state, pendingQuestion } = view;
  const { eligibility } = state;
  if (!eligibility) throw new Error("The claim graph stopped without an eligibility verdict");

  const status = statusFor(view);
  const details = {
    facts: state.facts,
    assessment: eligibility,
    clarifications: state.clarifications,
    pendingQuestion,
    explanation: state.explanation,
    critique: state.critique,
  };

  await saveClaimProgress(userId, claimId, {
    status,
    eligibility: eligibility.verdict,
    eligibilityReasoning: formatReasoning(eligibility),
    eligibilityFacts: details as unknown as Prisma.InputJsonValue,
    ...(state.draft ? { draftSubject: state.draft.subject, draftBody: state.draft.body } : {}),
  });

  if (state.draft) await appendAiRevision(claimId, state.draft.subject, state.draft.body);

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
  command: WorkflowCommand = { kind: "start" },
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

  const before = viewOf(await graph.getState(config));
  const isWaitingForUser = before.pendingQuestion !== null;

  if (command.kind === "resume" && !isWaitingForUser) {
    return { skipped: true, status: claim.status, eligibility: claim.eligibility };
  }

  if (command.kind === "resume") {
    await invokeGraph(graph, config, new Command({ resume: command.answer }));
  } else if (!isWaitingForUser && !before.isFinished) {
    await invokeGraph(
      graph,
      config,
      before.hasStarted
        ? null
        : { claimId, userId, claimType: claim.type, issueDescription: claim.issueDescription },
    );
  }

  return persistOutcome(userId, claimId, viewOf(await graph.getState(config)));
}
