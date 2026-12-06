import "server-only";

import { randomUUID } from "node:crypto";

import { ClaimStatus } from "@/generated/prisma/enums";
import type { StartClaimInput } from "@/lib/validators/claim.schema";
import { NotFoundError, ProviderError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { claimRequested } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import {
  caseBelongsToUser,
  itemBelongsToUser,
} from "@/server/modules/documents/documents.repository";

import { createClaim, markClaimFailed } from "./claims.repository";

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
