import type { DocumentItemDetails, DocumentRow } from "@/components/documents/document-types";
import type { ClaimStatus, ClaimType, ItemStatus, ReminderStatus, ReminderType } from "@/generated/prisma/enums";

export type ItemRow = {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  merchant: string | null;
  purchaseDate: string | null;
  priceMinor: number | null;
  currency: string;
  warrantyEndsAt: string | null;
  returnDeadline: string | null;
  status: ItemStatus;
  needsReview: boolean;
  createdAt: string;
};

export type ItemListPage = { items: ItemRow[]; nextCursor: string | null };

export type ItemDetail = DocumentItemDetails & {
  status: ItemStatus;
  createdAt: string;
  updatedAt: string;
  documents: Array<
    Pick<DocumentRow, "id" | "kind" | "status" | "originalFilename" | "mimeType" | "sizeBytes" | "createdAt"> & {
      sha256: string;
      hashVerifiedAt: string | null;
    }
  >;
  reminders: Array<{ id: string; type: ReminderType; remindAt: string; status: ReminderStatus }>;
  claims: Array<{ id: string; type: ClaimType; status: ClaimStatus; createdAt: string }>;
};
