import "server-only";

import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import { Command } from "@langchain/langgraph";

import type { Prisma } from "@/generated/prisma/client";
import { ClaimStatus, Eligibility, EvidenceEventType, RevisionAuthor } from "@/generated/prisma/enums";
import { getClaimGraph, type ClaimGraph } from "@/server/ai/graphs/claim/claim.graph";
import type {
  ApprovalDecision,
  ClaimStateType,
  EligibilityResult,
} from "@/server/ai/graphs/claim/claim.state";
import { withTransaction } from "@/server/db/transaction";
import { NotFoundError } from "@/server/errors";
import { refundClaimAllowance } from "@/server/modules/billing/billing.credits";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { sha256Hex } from "@/server/modules/evidence/evidence.hashing";

import { appendRevision, findClaimForUser, saveClaimProgress } from "./claims.repository";

const GRAPH_RECURSION_LIMIT = 40;

export type WorkflowCommand =
  | { kind: "start" }
  | { kind: "answer"; answer: string }
  | { kind: "decide"; decision: ApprovalDecision; editedBody?: string };

export type ClaimWorkflowOutcome = {
  skipped: boolean;
  status: ClaimStatus;
  eligibility: Eligibility | null;
};

type GraphSnapshot = Awaited<ReturnType<ClaimGraph["getState"]>>;

type PendingPause =
  | { kind: "clarification"; question: string }
  | { kind: "approval" };

type SnapshotView = {
  state: ClaimStateType;
  hasStarted: boolean;
  isFinished: boolean;
  pending: PendingPause | null;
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

function pendingFrom(snapshot: GraphSnapshot): PendingPause | null {
  const payload = snapshot.tasks.flatMap((task) => task.interrupts)[0]?.value as
    | Record<string, unknown>
    | undefined;
  if (!payload) return null;

  if (typeof payload.question === "string") {
    return { kind: "clarification", question: payload.question };
  }
  if (typeof payload.body === "string") return { kind: "approval" };
  return null;
}

function viewOf(snapshot: GraphSnapshot): SnapshotView {
  const hasStarted = Object.keys(snapshot.values).length > 0;

  return {
    state: snapshot.values as ClaimStateType,
    hasStarted,
    isFinished: hasStarted && snapshot.next.length === 0,
    pending: pendingFrom(snapshot),
  };
}

function statusFor({ state, pending }: SnapshotView): ClaimStatus {
  if (pending?.kind === "clarification") return ClaimStatus.NEEDS_INPUT;
  if (pending?.kind === "approval") return ClaimStatus.AWAITING_APPROVAL;
  if (state.explanation) return ClaimStatus.NOT_ELIGIBLE;
  if (state.decision === "reject") return ClaimStatus.REJECTED;
  if (state.decision === "approve" && state.finalBody) return ClaimStatus.APPROVED;
  return ClaimStatus.DRAFTING;
}

async function persistOutcome(
  userId: string,
  claimId: string,
  view: SnapshotView,
): Promise<ClaimWorkflowOutcome> {
  const { state, pending } = view;
  const { eligibility, draft } = state;
  if (!eligibility) throw new Error("The claim graph stopped without an eligibility verdict");

  const status = statusFor(view);
  const details = {
    facts: state.facts,
    assessment: eligibility,
    clarifications: state.clarifications,
    pendingQuestion: pending?.kind === "clarification" ? pending.question : null,
    explanation: state.explanation,
    critique: state.critique,
    draftNotes: draft
      ? { isLowConfidence: draft.isLowConfidence, isUserEdited: draft.isUserEdited }
      : null,
  };

  const wasSaved = await withTransaction(async (tx) => {
    const saved = await saveClaimProgress(
      userId,
      claimId,
      {
        status,
        eligibility: eligibility.verdict,
        eligibilityReasoning: formatReasoning(eligibility),
        eligibilityFacts: details as unknown as Prisma.InputJsonValue,
        ...(draft ? { draftSubject: draft.subject, draftBody: draft.body } : {}),
        ...(status === ClaimStatus.APPROVED && state.finalBody
          ? { finalBody: state.finalBody, approvedAt: new Date() }
          : {}),
      },
      tx,
    );
    if (!saved) return false;

    if (draft && !draft.isUserEdited) {
      await appendRevision(claimId, draft.subject, draft.body, RevisionAuthor.AI, tx);
    }

    const bodyHash = draft ? sha256Hex(draft.body) : null;

    if (status === ClaimStatus.AWAITING_APPROVAL && draft) {
      await appendEvent(
        {
          userId,
          type: EvidenceEventType.CLAIM_DRAFTED,
          subjectType: EVIDENCE_SUBJECT.CLAIM,
          subjectId: claimId,
          payload: {
            claimId,
            bodySha256: bodyHash,
            isLowConfidence: draft.isLowConfidence,
            isUserEdited: draft.isUserEdited,
          },
        },
        tx,
      );
    }

    if (status === ClaimStatus.APPROVED && state.finalBody) {
      await appendEvent(
        {
          userId,
          type: EvidenceEventType.CLAIM_APPROVED,
          subjectType: EVIDENCE_SUBJECT.CLAIM,
          subjectId: claimId,
          payload: { claimId, bodySha256: sha256Hex(state.finalBody) },
        },
        tx,
      );
    }

    return true;
  });

  if (!wasSaved) {
    const current = await findClaimForUser(userId, claimId);
    return {
      skipped: true,
      status: current?.status ?? status,
      eligibility: current?.eligibility ?? eligibility.verdict,
    };
  }

  if (status === ClaimStatus.NOT_ELIGIBLE) await refundClaimAllowance(userId, claimId);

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

  const skipped: ClaimWorkflowOutcome = {
    skipped: true,
    status: claim.status,
    eligibility: claim.eligibility,
  };
  if (claim.status !== ClaimStatus.DRAFTING) return skipped;

  const graph = await getClaimGraph();
  const config = {
    configurable: { thread_id: claim.graphThreadId },
    recursionLimit: GRAPH_RECURSION_LIMIT,
    runName: "claim-workflow",
    tags: ["claim", claim.type],
    metadata: { claimId },
  };

  const before = viewOf(await graph.getState(config));

  if (command.kind === "answer") {
    if (before.pending?.kind !== "clarification") return skipped;
    await invokeGraph(graph, config, new Command({ resume: command.answer }));
  } else if (command.kind === "decide") {
    if (before.pending?.kind !== "approval") return skipped;
    await invokeGraph(
      graph,
      config,
      new Command({ resume: { decision: command.decision, editedBody: command.editedBody } }),
    );
  } else if (!before.pending && !before.isFinished) {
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
