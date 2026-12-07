import type { ClaimStatus, ClaimType, DocumentKind, Eligibility } from "@/generated/prisma/enums";

export type ClaimRow = {
  id: string;
  type: ClaimType;
  status: ClaimStatus;
  eligibility: Eligibility | null;
  issueDescription: string;
  createdAt: string;
  sentAt: string | null;
  item: { id: string; name: string } | null;
  case: { id: string; title: string } | null;
};

export type ClaimListPage = { claims: ClaimRow[]; nextCursor: string | null };

type DeadlineFacts = { endsOn: string | null; status: "ACTIVE" | "EXPIRED" | "UNKNOWN"; daysRemaining: number | null };

export type ClaimFactsView = {
  today: string;
  item: {
    purchaseDate: string | null;
    daysSincePurchase: number | null;
    warranty: DeadlineFacts;
    returnWindow: DeadlineFacts;
  } | null;
  lease: {
    leaseStart: string | null;
    leaseEnd: string | null;
    daysSinceLeaseEnd: number | null;
    depositAmountMinor: number | null;
    currency: string;
  } | null;
};

export type ClaimDetail = {
  id: string;
  type: ClaimType;
  status: ClaimStatus;
  issueDescription: string;
  eligibility: Eligibility | null;
  recipientEmail: string | null;
  draftSubject: string | null;
  draftBody: string | null;
  finalBody: string | null;
  letterDocumentId: string | null;
  approvedAt: string | null;
  sentAt: string | null;
  failureReason: string | null;
  createdAt: string;
  item: { id: string; name: string } | null;
  case: { id: string; title: string } | null;
  details: {
    facts: ClaimFactsView | null;
    reasons: string[];
    missingInformation: string[];
    clarifications: Array<{ question: string; answer: string }>;
    pendingQuestion: string | null;
    explanation: { summary: string; alternatives: string[] } | null;
    critiqueIssues: Array<{ statement: string; problem: string }>;
    isLowConfidence: boolean;
  };
  revisions: Array<{
    id: string;
    version: number;
    subject: string;
    body: string;
    author: "AI" | "USER";
    createdAt: string;
  }>;
  documents: Array<{ id: string; kind: DocumentKind; originalFilename: string; sizeBytes: number }>;
};

export const WORKING_STATUSES: ReadonlyArray<ClaimStatus> = ["DRAFTING", "APPROVED"];
export const CANCELLABLE_STATUSES: ReadonlyArray<ClaimStatus> = ["DRAFTING", "NEEDS_INPUT", "AWAITING_APPROVAL"];
