import type {
  CaseType,
  DocumentKind,
  ComparisonStatus,
  DocumentStatus,
  FindingDecision,
  FindingSeverity,
  MovePhase,
} from "@/generated/prisma/enums";

export type CaseRow = {
  id: string;
  type: CaseType;
  title: string;
  propertyAddress: string | null;
  counterpartyName: string | null;
  leaseStart: string | null;
  leaseEnd: string | null;
  depositAmountMinor: number | null;
  currency: string;
  createdAt: string;
  roomCount: number;
  photoCount: number;
};

export type CaseCore = {
  id: string;
  type: CaseType;
  title: string;
  counterpartyName: string | null;
  counterpartyEmail: string | null;
  propertyAddress: string | null;
  leaseStart: string | null;
  leaseEnd: string | null;
  depositAmountMinor: number | null;
  currency: string;
  notes: string | null;
};

export type CaseRoom = {
  roomId: string;
  name: string;
  moveInPhotos: number;
  moveOutPhotos: number;
  isReady: boolean;
};

export type CasePhoto = {
  id: string;
  originalFilename: string;
  status: DocumentStatus;
  roomId: string | null;
  movePhase: MovePhase | null;
  capturedAt: string | null;
  hasThumbnail: boolean;
};

export type CaseFinding = {
  id: string;
  area: string;
  description: string;
  severity: FindingSeverity;
  confidence: number;
  decision: FindingDecision;
  userNote: string | null;
};

export type CaseComparison = {
  id: string;
  roomId: string;
  roomName: string;
  status: ComparisonStatus;
  summary: string | null;
  moveInDocumentId: string;
  moveOutDocumentId: string;
  completedAt: string | null;
  findings: CaseFinding[];
};

export type CaseDocument = {
  id: string;
  kind: DocumentKind;
  status: DocumentStatus;
  originalFilename: string;
  sizeBytes: number;
};

export type CaseDetail = {
  case: CaseCore;
  documents: CaseDocument[];
  rooms: CaseRoom[];
  unassignedPhotos: number;
  readiness: { isReady: boolean; missing: string[] };
  dispute: { pendingFindings: number; confirmedFindings: number; canStartLetter: boolean };
  photos: CasePhoto[];
  comparisons: CaseComparison[];
};

export const CASE_TYPE_LABELS = {
  RENTAL: "Rental",
  PURCHASE_DISPUTE: "Purchase dispute",
  GENERAL: "General",
} satisfies Record<CaseType, string>;

export function isActiveComparison(status: ComparisonStatus): boolean {
  return status === "PENDING" || status === "RUNNING";
}

export function isPhotoInFlight(status: DocumentStatus): boolean {
  return status === "PENDING_UPLOAD" || status === "UPLOADED" || status === "PROCESSING";
}
