import type { DocumentKind, DocumentSource, DocumentStatus } from "@/generated/prisma/enums";

export type DocumentRow = {
  id: string;
  kind: DocumentKind;
  source: DocumentSource;
  status: DocumentStatus;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  errorMessage: string | null;
  hasThumbnail: boolean;
  createdAt: string;
  item: { id: string; name: string } | null;
};

export type DocumentListPage = { documents: DocumentRow[]; nextCursor: string | null };

export type DocumentItemDetails = {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  merchant: string | null;
  purchaseDate: string | null;
  priceMinor: number | null;
  currency: string;
  warrantyMonths: number | null;
  warrantyEndsAt: string | null;
  returnWindowDays: number | null;
  returnDeadline: string | null;
  notes: string | null;
  needsReview: boolean;
  fieldsConfidence: Record<string, number> | null;
};

export type DocumentDetail = DocumentRow & {
  sha256: string;
  hashVerifiedAt: string | null;
  pageCount: number | null;
  capturedAt: string | null;
  extractedText: string | null;
  extraction: { kind: string; confidence: number; fields: Record<string, unknown> } | null;
  classificationConfidence: number | null;
  parentDocumentId: string | null;
  updatedAt: string;
  item: DocumentItemDetails | null;
  attachments: DocumentRow[];
};

export type VerifyResult = {
  matches: boolean;
  storedSha256: string;
  actualSha256: string;
  checkedAt: string;
};

export const IN_FLIGHT_STATUSES: ReadonlyArray<DocumentRow["status"]> = ["PENDING_UPLOAD", "UPLOADED", "PROCESSING"];

export function isInFlight(status: DocumentRow["status"] | undefined): boolean {
  return status !== undefined && IN_FLIGHT_STATUSES.includes(status);
}
