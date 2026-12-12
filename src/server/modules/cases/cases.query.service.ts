import "server-only";

import { DocumentKind } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

import { getCaseOverview, listPhotos } from "./cases.service";
import { listComparisons } from "./comparisons.service";

export async function listCasesWithCounts(userId: string) {
  const cases = await prisma.case.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      title: true,
      propertyAddress: true,
      counterpartyName: true,
      leaseStart: true,
      leaseEnd: true,
      depositAmountMinor: true,
      currency: true,
      createdAt: true,
      _count: { select: { rooms: true, documents: true } },
    },
  });

  return {
    cases: cases.map(({ _count, ...rest }) => ({
      ...rest,
      roomCount: _count.rooms,
      photoCount: _count.documents,
    })),
  };
}

export async function getCaseDetail(userId: string, caseId: string) {
  const [overview, photos, comparisonData, documents] = await Promise.all([
    getCaseOverview(userId, caseId),
    listPhotos(userId, caseId),
    listComparisons(userId, caseId),
    prisma.document.findMany({
      where: { userId, caseId, deletedAt: null, kind: { not: DocumentKind.PHOTO } },
      orderBy: { createdAt: "asc" },
      select: { id: true, kind: true, status: true, originalFilename: true, sizeBytes: true },
    }),
  ]);

  return {
    case: overview.case,
    documents,
    rooms: overview.rooms,
    unassignedPhotos: overview.unassignedPhotos,
    readiness: overview.readiness,
    dispute: overview.dispute,
    photos: photos.map(({ thumbnailKey, ...photo }) => ({ ...photo, hasThumbnail: Boolean(thumbnailKey) })),
    comparisons: comparisonData.comparisons.map((comparison) => ({
      id: comparison.id,
      roomId: comparison.roomId,
      roomName: comparison.room.name,
      status: comparison.status,
      summary: comparison.summary,
      moveInDocumentId: comparison.moveInDocumentId,
      moveOutDocumentId: comparison.moveOutDocumentId,
      completedAt: comparison.completedAt,
      findings: comparison.findings.map((finding) => ({
        id: finding.id,
        area: finding.area,
        description: finding.description,
        severity: finding.severity,
        confidence: finding.confidence,
        decision: finding.decision,
        userNote: finding.userNote,
      })),
    })),
  };
}
