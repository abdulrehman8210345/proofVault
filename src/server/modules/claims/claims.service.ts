import "server-only";

import { randomUUID } from "node:crypto";

import { ClaimStatus } from "@/generated/prisma/enums";
import type { StartClaimInput, SubmitClarificationInput } from "@/lib/validators/claim.schema";
import { ConflictError, NotFoundError, ProviderError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { claimDecision, claimRequested } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import {
  caseBelongsToUser,
  itemBelongsToUser,
} from "@/server/modules/documents/documents.repository";

import {
  createClaim,
  findClaimForUser,
  markClaimFailed,
  moveClaimStatus,
} from "./claims.repository";

const START_FAILURE_REASON = "The claim could not be queued.";

export async function startClaim(userId: string, input: StartClaimInput) {
  if (input.itemId && !(await itemBelongsToUser(userId, input.itemId))) throw new NotFoundError();
  if (input.caseId && !(await caseBelongsToUser(userId, input.caseId))) throw new NotFoundError();

  const claimId = randomUUID();
  const claim = await createClaim({
    id: claimId,
    userId,
    itemId: input.itemId,
    caseId: input.caseId,
    type: input.type,
    status: ClaimStatus.DRAFTING,
    issueDescription: input.issueDescription,
    recipientEmail: input.recipientEmail,
    graphThreadId: `claim:${claimId}`,
  });

  try {
    await inngest.send(claimRequested.create({ claimId, userId }, { id: `claim-requested-${claimId}` }));
  } catch (error) {
    createLogger({ module: "claims", userId }).error(
      { err: error, event: "claims.not_queued", claimId },
      "Could not queue the claim workflow",
    );
    await markClaimFailed(userId, claimId, START_FAILURE_REASON);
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
