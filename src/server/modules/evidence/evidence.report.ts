import "server-only";

import {
  DocumentKind,
  DocumentStatus,
  FindingDecision,
  MovePhase,
} from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import { NotFoundError } from "@/server/errors";

import { verifyChain, type ChainVerification } from "./evidence.verification";

const MAX_REPORT_EVENTS = 500;

export type ReportSubject =
  | { type: "CASE"; id: string }
  | { type: "ITEM"; id: string };

export type ReportDocument = {
  filename: string;
  kind: DocumentKind;
  uploadedAt: Date;
  sha256: string;
  hashVerifiedAt: Date | null;
  sizeBytes: number;
};

export type ReportRoom = {
  name: string;
  moveInPhotos: number;
  moveOutPhotos: number;
};

export type ReportFinding = {
  roomName: string;
  area: string;
  description: string;
  severity: string;
  decidedAt: Date | null;
  userNote: string | null;
};

export type ReportEvent = {
  seq: number;
  type: string;
  occurredAt: Date;
  eventHash: string;
};

export type ReportData = {
  generatedAt: Date;
  ownerName: string;
  subject: {
    type: "CASE" | "ITEM";
    title: string;
    details: { label: string; value: string }[];
  };
  chain: ChainVerification;
  documents: ReportDocument[];
  rooms: ReportRoom[];
  confirmedFindings: ReportFinding[];
  events: ReportEvent[];
  eventsTruncated: boolean;
};

function formatDay(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

function formatMoney(minor: number | null, currency: string): string | null {
  return minor === null ? null : `${(minor / 100).toFixed(2)} ${currency}`;
}

function compactDetails(entries: [string, string | null | undefined][]) {
  return entries.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

async function loadCaseSubject(userId: string, caseId: string) {
  const found = await prisma.case.findFirst({
    where: { id: caseId, userId },
    include: {
      rooms: { orderBy: { sortOrder: "asc" } },
      claims: { select: { id: true } },
    },
  });
  if (!found) throw new NotFoundError();

  return {
    title: found.title,
    details: compactDetails([
      ["Type", found.type],
      ["Property", found.propertyAddress],
      ["Counterparty", found.counterpartyName],
      ["Lease start", formatDay(found.leaseStart)],
      ["Lease end", formatDay(found.leaseEnd)],
      ["Deposit", formatMoney(found.depositAmountMinor, found.currency)],
    ]),
    rooms: found.rooms,
    claimIds: found.claims.map((claim) => claim.id),
    documentWhere: { caseId },
  };
}

async function loadItemSubject(userId: string, itemId: string) {
  const found = await prisma.item.findFirst({
    where: { id: itemId, userId },
    include: { claims: { select: { id: true } } },
  });
  if (!found) throw new NotFoundError();

  return {
    title: found.name,
    details: compactDetails([
      ["Brand", found.brand],
      ["Model", found.model],
      ["Serial number", found.serialNumber],
      ["Merchant", found.merchant],
      ["Purchase date", formatDay(found.purchaseDate)],
      ["Price", formatMoney(found.priceMinor, found.currency)],
      ["Warranty ends", formatDay(found.warrantyEndsAt)],
      ["Return deadline", formatDay(found.returnDeadline)],
    ]),
    rooms: [],
    claimIds: found.claims.map((claim) => claim.id),
    documentWhere: { itemId },
  };
}

export async function buildReportData(userId: string, subject: ReportSubject): Promise<ReportData> {
  const loaded =
    subject.type === "CASE"
      ? await loadCaseSubject(userId, subject.id)
      : await loadItemSubject(userId, subject.id);

  const [owner, documents, comparisons, chain] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true } }),
    prisma.document.findMany({
      where: {
        userId,
        ...loaded.documentWhere,
        deletedAt: null,
        status: { not: DocumentStatus.PENDING_UPLOAD },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        originalFilename: true,
        kind: true,
        createdAt: true,
        sha256: true,
        hashVerifiedAt: true,
        sizeBytes: true,
        roomId: true,
        movePhase: true,
      },
    }),
    subject.type === "CASE"
      ? prisma.photoComparison.findMany({
          where: { userId, caseId: subject.id },
          select: {
            id: true,
            room: { select: { name: true } },
            findings: { where: { decision: FindingDecision.CONFIRMED }, orderBy: { createdAt: "asc" } },
          },
        })
      : Promise.resolve([]),
    verifyChain(userId),
  ]);

  const rooms: ReportRoom[] = loaded.rooms.map((room) => {
    const photos = documents.filter((document) => document.roomId === room.id);
    return {
      name: room.name,
      moveInPhotos: photos.filter((photo) => photo.movePhase === MovePhase.MOVE_IN).length,
      moveOutPhotos: photos.filter((photo) => photo.movePhase === MovePhase.MOVE_OUT).length,
    };
  });

  const confirmedFindings: ReportFinding[] = comparisons.flatMap((comparison) =>
    comparison.findings.map((finding) => ({
      roomName: comparison.room.name,
      area: finding.area,
      description: finding.description,
      severity: finding.severity,
      decidedAt: finding.decidedAt,
      userNote: finding.userNote,
    })),
  );

  const subjectIds = [
    subject.id,
    ...documents.map((document) => document.id),
    ...loaded.claimIds,
    ...comparisons.flatMap((comparison) => comparison.findings.map((finding) => finding.id)),
  ];

  const events = await prisma.evidenceEvent.findMany({
    where: { userId, subjectId: { in: subjectIds } },
    orderBy: { seq: "asc" },
    take: MAX_REPORT_EVENTS + 1,
    select: { seq: true, type: true, occurredAt: true, eventHash: true },
  });

  return {
    generatedAt: new Date(),
    ownerName: owner.name?.trim() || owner.email,
    subject: { type: subject.type, title: loaded.title, details: loaded.details },
    chain,
    documents: documents.map((document) => ({
      filename: document.originalFilename,
      kind: document.kind,
      uploadedAt: document.createdAt,
      sha256: document.sha256,
      hashVerifiedAt: document.hashVerifiedAt,
      sizeBytes: document.sizeBytes,
    })),
    rooms,
    confirmedFindings,
    events: events.slice(0, MAX_REPORT_EVENTS),
    eventsTruncated: events.length > MAX_REPORT_EVENTS,
  };
}
