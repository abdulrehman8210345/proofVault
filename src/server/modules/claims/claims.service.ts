import "server-only";

import { randomUUID } from "node:crypto";

import { CaseType, ClaimStatus, ClaimType, RevisionAuthor } from "@/generated/prisma/enums";
import type {
  DecideClaimInput,
  EditDraftInput,
  StartClaimInput,
  SubmitClarificationInput,
} from "@/lib/validators/claim.schema";
import { withTransaction } from "@/server/db/transaction";
import { ConflictError, NotFoundError, ProviderError, ValidationError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { claimDecision, claimRequested } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import { refundClaimAllowance, reserveClaimAllowance } from "@/server/modules/billing/billing.credits";
import { findCaseForUser } from "@/server/modules/cases/cases.repository";
import { countPendingFindings } from "@/server/modules/cases/comparisons.repository";
import { enforceRateLimit } from "@/server/security/rate-limit";
import {
  caseBelongsToUser,
  itemBelongsToUser,
} from "@/server/modules/documents/documents.repository";

import { linkClaimEvidence } from "./claims.evidence";
import {
  appendRevision,
  createClaim,
  findClaimForUser,
  listRevisions,
  markClaimFailed,
  moveClaimStatus,
  moveClaimToStatus,
  saveDraftBody,
  saveRecipientEmail,
} from "./claims.repository";

const START_FAILURE_REASON = "The claim could not be queued.";

async function assertRentalClaimIsReady(userId: string, caseId: string): Promise<void> {
  const rentalCase = await findCaseForUser(userId, caseId);
  if (!rentalCase) throw new NotFoundError();
  if (rentalCase.type !== CaseType.RENTAL) {
    throw new ValidationError("A deposit dispute needs a rental case.");
  }
  if ((await countPendingFindings(caseId)) > 0) {
    throw new ConflictError("Review every photo finding before starting the dispute letter.");
  }
}

export async function startClaim(userId: string, input: StartClaimInput) {
  await enforceRateLimit(userId, "START_CLAIM");
  if (input.itemId && !(await itemBelongsToUser(userId, input.itemId))) throw new NotFoundError();
  if (input.caseId && !(await caseBelongsToUser(userId, input.caseId))) throw new NotFoundError();
  if (input.type === ClaimType.DEPOSIT_DISPUTE && input.caseId) {
    await assertRentalClaimIsReady(userId, input.caseId);
  }

  const recipientEmail =
    input.recipientEmail ??
    (input.caseId ? (await findCaseForUser(userId, input.caseId))?.counterpartyEmail : null) ??
    undefined;

  const claimId = randomUUID();
  const claim = await withTransaction(async (tx) => {
    const created = await createClaim(
      {
        id: claimId,
        userId,
        itemId: input.itemId,
        caseId: input.caseId,
        type: input.type,
        status: ClaimStatus.DRAFTING,
        issueDescription: input.issueDescription,
        recipientEmail,
        graphThreadId: `claim:${claimId}`,
      },
      tx,
    );
    await reserveClaimAllowance(userId, claimId, tx);
    await linkClaimEvidence(userId, created, tx);

    return created;
  });

  try {
    await inngest.send(claimRequested.create({ claimId, userId }, { id: `claim-requested-${claimId}` }));
  } catch (error) {
    createLogger({ module: "claims", userId }).error(
      { err: error, event: "claims.not_queued", claimId },
      "Could not queue the claim workflow",
    );
    await markClaimFailed(userId, claimId, START_FAILURE_REASON);
    await refundClaimAllowance(userId, claimId);
    throw new ProviderError("We couldn't start your claim. Please try again.");
  }

  return claim;
}

export async function submitClarification(
  userId: string,
  { claimId, answer }: SubmitClarificationInput,
): Promise<void> {
  const claim = await findClaimForUser(userId, claimId);
  if (!claim) throw new NotFoundError();

  const moved = await moveClaimStatus(userId, claimId, ClaimStatus.NEEDS_INPUT, ClaimStatus.DRAFTING);
  if (!moved) throw new ConflictError("This claim is not waiting for an answer.");

  try {
    await inngest.send(
      claimDecision.create(
        { claimId, userId, decision: "clarify", answer },
        { id: `claim-clarify-${claimId}-${randomUUID()}` },
      ),
    );
  } catch (error) {
    createLogger({ module: "claims", userId }).error(
      { err: error, event: "claims.answer_not_queued", claimId },
      "Could not queue the clarification answer",
    );
    await moveClaimStatus(userId, claimId, ClaimStatus.DRAFTING, ClaimStatus.NEEDS_INPUT);
    throw new ProviderError("We couldn't send your answer. Please try again.");
  }
}

export async function getClaim(userId: string, claimId: string) {
  const claim = await findClaimForUser(userId, claimId);
  if (!claim) throw new NotFoundError();

  return claim;
}

export async function listClaimRevisions(userId: string, claimId: string) {
  await getClaim(userId, claimId);
  return listRevisions(userId, claimId);
}

export async function decideClaim(
  userId: string,
  { claimId, decision, recipientEmail }: DecideClaimInput,
): Promise<{ status: ClaimStatus }> {
  const claim = await getClaim(userId, claimId);

  const alreadyDecided: ClaimStatus[] =
    decision === "approve"
      ? [ClaimStatus.APPROVED, ClaimStatus.SENT]
      : [ClaimStatus.REJECTED];
  if (alreadyDecided.includes(claim.status) || claim.status === ClaimStatus.DRAFTING) {
    return { status: claim.status };
  }
  if (claim.status !== ClaimStatus.AWAITING_APPROVAL) {
    throw new ConflictError("This claim is not waiting for your decision.");
  }

  if (decision === "approve") {
    const recipient = recipientEmail ?? claim.recipientEmail;
    if (!recipient) {
      throw new ValidationError("Add the recipient's email address to send this claim.");
    }
    if (recipient !== claim.recipientEmail) await saveRecipientEmail(userId, claimId, recipient);
  }

  const moved = await moveClaimStatus(
    userId,
    claimId,
    ClaimStatus.AWAITING_APPROVAL,
    ClaimStatus.DRAFTING,
  );
  if (!moved) return { status: ClaimStatus.DRAFTING };

  try {
    await inngest.send(
      claimDecision.create(
        { claimId, userId, decision },
        { id: `claim-decision-${claimId}-${randomUUID()}` },
      ),
    );
  } catch (error) {
    createLogger({ module: "claims", userId }).error(
      { err: error, event: "claims.decision_not_queued", claimId },
      "Could not queue the claim decision",
    );
    await moveClaimStatus(userId, claimId, ClaimStatus.DRAFTING, ClaimStatus.AWAITING_APPROVAL);
    throw new ProviderError("We couldn't record your decision. Please try again.");
  }

  return { status: ClaimStatus.DRAFTING };
}

export async function editDraft(userId: string, { claimId, body }: EditDraftInput): Promise<void> {
  const claim = await getClaim(userId, claimId);
  if (claim.status !== ClaimStatus.AWAITING_APPROVAL) {
    throw new ConflictError("This letter can't be edited right now.");
  }

  await withTransaction(async (tx) => {
    const moved = await moveClaimStatus(
      userId,
      claimId,
      ClaimStatus.AWAITING_APPROVAL,
      ClaimStatus.DRAFTING,
      tx,
    );
    if (!moved) throw new ConflictError("This letter can't be edited right now.");

    await saveDraftBody(userId, claimId, body, tx);
    await appendRevision(claimId, claim.draftSubject ?? "", body, RevisionAuthor.USER, tx);
  });

  try {
    await inngest.send(
      claimDecision.create(
        { claimId, userId, decision: "edit", editedBody: body },
        { id: `claim-edit-${claimId}-${randomUUID()}` },
      ),
    );
  } catch (error) {
    createLogger({ module: "claims", userId }).error(
      { err: error, event: "claims.edit_not_queued", claimId },
      "Could not queue the edited letter",
    );
    await moveClaimStatus(userId, claimId, ClaimStatus.DRAFTING, ClaimStatus.AWAITING_APPROVAL);
    throw new ProviderError("We couldn't save your edit. Please try again.");
  }
}

const CANCELLABLE_STATUSES: ClaimStatus[] = [
  ClaimStatus.DRAFTING,
  ClaimStatus.NEEDS_INPUT,
  ClaimStatus.AWAITING_APPROVAL,
];

export async function cancelClaim(userId: string, claimId: string): Promise<{ status: ClaimStatus }> {
  const claim = await getClaim(userId, claimId);
  if (claim.status === ClaimStatus.CANCELLED) return { status: ClaimStatus.CANCELLED };

  const cancelled = await moveClaimToStatus(
    userId,
    claimId,
    CANCELLABLE_STATUSES,
    ClaimStatus.CANCELLED,
  );
  if (!cancelled) throw new ConflictError("This claim can no longer be cancelled.");

  await refundClaimAllowance(userId, claimId);
  return { status: ClaimStatus.CANCELLED };
}
