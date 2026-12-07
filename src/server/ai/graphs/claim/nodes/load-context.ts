import "server-only";

import { ClaimType } from "@/generated/prisma/enums";
import { toCalendarString } from "@/lib/deadlines";
import { NotFoundError } from "@/server/errors";
import { findCaseForUser } from "@/server/modules/cases/cases.repository";
import {
  loadClaimEvidenceDocuments,
  loadPhotoEvidence,
} from "@/server/modules/claims/claims.evidence";
import { findClaimForUser } from "@/server/modules/claims/claims.repository";
import { findItemForUser } from "@/server/modules/items/items.repository";
import { findUserDisplayName } from "@/server/modules/users/users.repository";

import type { ClaimContext, ClaimStateType, ClaimStateUpdate } from "../claim.state";

export async function loadContext(state: ClaimStateType): Promise<ClaimStateUpdate> {
  const { userId, claimId } = state;

  const claim = await findClaimForUser(userId, claimId);
  if (!claim) throw new NotFoundError();

  const [item, claimCase, senderName] = await Promise.all([
    claim.itemId ? findItemForUser(userId, claim.itemId) : null,
    claim.caseId ? findCaseForUser(userId, claim.caseId) : null,
    findUserDisplayName(userId),
  ]);
  const [documents, photoEvidence] = await Promise.all([
    loadClaimEvidenceDocuments(userId, claim),
    claim.type === ClaimType.DEPOSIT_DISPUTE && claimCase
      ? loadPhotoEvidence(userId, claimCase.id)
      : null,
  ]);

  const context: ClaimContext = {
    senderName,
    item: item && {
      id: item.id,
      name: item.name,
      brand: item.brand,
      model: item.model,
      serialNumber: item.serialNumber,
      merchant: item.merchant,
      status: item.status,
      purchaseDate: toCalendarString(item.purchaseDate),
      priceMinor: item.priceMinor,
      currency: item.currency,
      warrantyMonths: item.warrantyMonths,
      warrantyEndsAt: toCalendarString(item.warrantyEndsAt),
      returnWindowDays: item.returnWindowDays,
      returnDeadline: toCalendarString(item.returnDeadline),
    },
    case: claimCase && {
      id: claimCase.id,
      title: claimCase.title,
      counterpartyName: claimCase.counterpartyName,
      propertyAddress: claimCase.propertyAddress,
      leaseStart: toCalendarString(claimCase.leaseStart),
      leaseEnd: toCalendarString(claimCase.leaseEnd),
      depositAmountMinor: claimCase.depositAmountMinor,
      currency: claimCase.currency,
    },
    photoEvidence,
    documents: documents.map((document) => ({
      id: document.id,
      kind: document.kind,
      filename: document.originalFilename,
    })),
  };

  return {
    context,
    claimType: claim.type,
    issueDescription: claim.issueDescription,
  };
}
