import type { ClaimType, DocumentKind, ReminderType } from "@/generated/prisma/enums";

export const CLAIM_TYPE_LABELS = {
  WARRANTY: "Warranty claim",
  RETURN: "Return request",
  DEPOSIT_DISPUTE: "Deposit dispute",
} satisfies Record<ClaimType, string>;

export const DOCUMENT_KIND_LABELS = {
  RECEIPT: "Receipt",
  INVOICE: "Invoice",
  WARRANTY_CARD: "Warranty card",
  MANUAL: "Manual",
  PHOTO: "Photo",
  LEASE: "Lease",
  EMAIL: "Email",
  LETTER_PDF: "Letter",
  OTHER: "Document",
} satisfies Record<DocumentKind, string>;

export const REMINDER_TYPE_LABELS = {
  WARRANTY_EXPIRY: "Warranty ends",
  RETURN_DEADLINE: "Return window closes",
  LEASE_END: "Lease ends",
} satisfies Record<ReminderType, string>;
