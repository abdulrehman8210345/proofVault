import "server-only";

import { ClaimType, DocumentKind } from "@/generated/prisma/enums";
import { toCalendarString } from "@/lib/deadlines";
import type { PhotoEvidence } from "@/server/ai/graphs/claim/claim.state";
import type { DbClient } from "@/server/db/transaction";
import { listComparisonsForEvidence } from "@/server/modules/cases/comparisons.repository";
import { listDocumentsForScope } from "@/server/modules/documents/documents.repository";

import { linkClaimDocuments, listClaimDocuments } from "./claims.repository";

export type EvidenceClaim = {
  id: string;
  type: ClaimType;
  itemId: string | null;
  caseId: string | null;
};

type EvidenceLink = { claimId: string; documentId: string; relevanceNote: string | null };

export async function loadPhotoEvidence(userId: string, caseId: string): Promise<PhotoEvidence> {
  const comparisons = await listComparisonsForEvidence(userId, caseId);

  return {
    comparedRooms: comparisons.map((comparison) => ({
      roomName: comparison.room.name,
      moveInPhotoDate: toCalendarString(comparison.moveInDocument.capturedAt),
      moveOutPhotoDate: toCalendarString(comparison.moveOutDocument.capturedAt),
      confirmedFindings: comparison.findings.length,
    })),
    confirmedFindings: comparisons.flatMap((comparison) =>
      comparison.findings.map((finding) => ({
        roomName: comparison.room.name,
        area: finding.area,
        description: finding.description,
        severity: finding.severity,
        userNote: finding.userNote,
      })),
    ),
  };
}

async function collectRentalEvidence(userId: string, claim: EvidenceClaim, caseId: string) {
  const [documents, comparisons] = await Promise.all([
    listDocumentsForScope(userId, { caseId }),
    listComparisonsForEvidence(userId, caseId),
  ]);

  const links = new Map<string, EvidenceLink>();
  const add = (documentId: string, relevanceNote: string) =>
    links.set(documentId, { claimId: claim.id, documentId, relevanceNote });

  for (const document of documents) {
    if (document.kind === DocumentKind.LEASE) add(document.id, "Lease agreement");
  }
  for (const comparison of comparisons) {
    if (comparison.findings.length === 0) continue;

    add(comparison.moveInDocument.id, `Move-in photo, ${comparison.room.name}`);
    add(comparison.moveOutDocument.id, `Move-out photo, ${comparison.room.name}`);
  }

  return [...links.values()];
}

async function collectPurchaseEvidence(userId: string, claim: EvidenceClaim) {
  const documents = await listDocumentsForScope(userId, {
    itemId: claim.itemId,
    caseId: claim.caseId,
  });

  return documents
    .filter((document) => document.kind !== DocumentKind.LETTER_PDF)
    .map((document) => ({ claimId: claim.id, documentId: document.id, relevanceNote: null }));
}

export async function linkClaimEvidence(
  userId: string,
  claim: EvidenceClaim,
  db: DbClient,
): Promise<void> {
  const links =
    claim.type === ClaimType.DEPOSIT_DISPUTE && claim.caseId
      ? await collectRentalEvidence(userId, claim, claim.caseId)
      : await collectPurchaseEvidence(userId, claim);

  await linkClaimDocuments(links, db);
}

export async function loadClaimEvidenceDocuments(userId: string, claim: EvidenceClaim) {
  const linked = await listClaimDocuments(userId, claim.id);
  const documents =
    linked.length > 0
      ? linked
      : await listDocumentsForScope(userId, { itemId: claim.itemId, caseId: claim.caseId });

  return documents.filter((document) => document.kind !== DocumentKind.LETTER_PDF);
}
