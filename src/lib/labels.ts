import type { ClaimType, DocumentKind, EvidenceEventType, ReminderType } from "@/generated/prisma/enums";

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

export const EVIDENCE_EVENT_LABELS = {
  DOCUMENT_UPLOADED: "Document uploaded",
  DOCUMENT_VERIFIED: "File fingerprint confirmed",
  DOCUMENT_DELETED: "Document deleted",
  ITEM_CREATED: "Item added",
  ITEM_FIELD_CHANGED: "Item updated",
  COMPARISON_COMPLETED: "Photo comparison completed",
  FINDING_DECIDED: "Finding decided",
  CLAIM_DRAFTED: "Claim letter drafted",
  CLAIM_APPROVED: "Claim letter approved",
  CLAIM_SENT: "Claim sent",
  PURCHASE_COMPLETED: "Purchase completed",
  CHAIN_VERIFIED: "Timeline verified",
  REPORT_GENERATED: "Evidence report generated",
} satisfies Record<EvidenceEventType, string>;
