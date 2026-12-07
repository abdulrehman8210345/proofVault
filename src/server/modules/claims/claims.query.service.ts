import "server-only";

import type { ListClaimsQuery } from "@/lib/validators/claim.schema";
import { prisma } from "@/server/db/client";
import { NotFoundError } from "@/server/errors";

import { listClaimDocuments, listRevisions } from "./claims.repository";

type StoredDetails = {
  facts?: unknown;
  assessment?: { reasons?: Array<{ statement: string }>; missingInformation?: string[] };
  clarifications?: Array<{ question: string; answer: string }>;
  pendingQuestion?: string | null;
  explanation?: { summary: string; alternatives: string[] } | null;
  critique?: { verdict: "PASS" | "FAIL"; issues: Array<{ statement: string; problem: string }> } | null;
  draftNotes?: { isLowConfidence: boolean; isUserEdited: boolean } | null;
};

function readDetails(raw: unknown) {
  const details = (raw ?? {}) as StoredDetails;

  return {
    facts: details.facts ?? null,
    reasons: details.assessment?.reasons?.map((reason) => reason.statement) ?? [],
    missingInformation: details.assessment?.missingInformation ?? [],
    clarifications: details.clarifications ?? [],
    pendingQuestion: details.pendingQuestion ?? null,
    explanation: details.explanation ?? null,
    critiqueIssues: details.critique?.verdict === "FAIL" ? details.critique.issues : [],
    isLowConfidence: details.draftNotes?.isLowConfidence ?? false,
  };
}

export async function listClaims(userId: string, { status, limit, cursor }: ListClaimsQuery) {
  const rows = await prisma.claim.findMany({
    where: { userId, ...(status ? { status } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      type: true,
      status: true,
      eligibility: true,
      issueDescription: true,
      createdAt: true,
      sentAt: true,
      item: { select: { id: true, name: true } },
      case: { select: { id: true, title: true } },
    },
  });

  const hasMore = rows.length > limit;
  const claims = hasMore ? rows.slice(0, limit) : rows;
  return { claims, nextCursor: hasMore ? claims[claims.length - 1].id : null };
}

export async function getClaimDetail(userId: string, claimId: string) {
  const claim = await prisma.claim.findFirst({
    where: { id: claimId, userId },
    include: {
      item: { select: { id: true, name: true } },
      case: { select: { id: true, title: true } },
    },
  });
  if (!claim) throw new NotFoundError();

  const [revisions, documents] = await Promise.all([
    listRevisions(userId, claimId),
    listClaimDocuments(userId, claimId),
  ]);

  return {
    id: claim.id,
    type: claim.type,
    status: claim.status,
    issueDescription: claim.issueDescription,
    eligibility: claim.eligibility,
    recipientEmail: claim.recipientEmail,
    draftSubject: claim.draftSubject,
    draftBody: claim.draftBody,
    finalBody: claim.finalBody,
    letterDocumentId: claim.letterDocumentId,
    approvedAt: claim.approvedAt,
    sentAt: claim.sentAt,
    failureReason: claim.failureReason,
    createdAt: claim.createdAt,
    item: claim.item,
    case: claim.case,
    details: readDetails(claim.eligibilityFacts),
    revisions: revisions.map(({ id, version, subject, body, author, createdAt }) => ({
      id,
      version,
      subject,
      body,
      author,
      createdAt,
    })),
    documents: documents.map(({ id, kind, originalFilename, sizeBytes }) => ({
      id,
      kind,
      originalFilename,
      sizeBytes,
    })),
  };
}
