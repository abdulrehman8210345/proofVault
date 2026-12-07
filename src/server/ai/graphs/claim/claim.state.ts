import { Annotation } from "@langchain/langgraph";

import type { ItemDateFacts } from "@/lib/item-date-facts";

import type { ClaimType, DocumentKind, Eligibility, ItemStatus } from "@/generated/prisma/enums";
import type { IneligibleExplanation } from "@/server/ai/schemas/ineligible-explanation.schema";
import type { IssueAnalysis } from "@/server/ai/schemas/issue-analysis.schema";
import type { LetterCritiqueOutput } from "@/server/ai/schemas/letter-critique.schema";

export type ClaimItemContext = {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  merchant: string | null;
  status: ItemStatus;
  purchaseDate: string | null;
  priceMinor: number | null;
  currency: string;
  warrantyMonths: number | null;
  warrantyEndsAt: string | null;
  returnWindowDays: number | null;
  returnDeadline: string | null;
};

export type ClaimCaseContext = {
  id: string;
  title: string;
  counterpartyName: string | null;
  propertyAddress: string | null;
  leaseStart: string | null;
  leaseEnd: string | null;
  depositAmountMinor: number | null;
  currency: string;
};

export type ClaimDocumentContext = {
  id: string;
  kind: DocumentKind;
  filename: string;
};

export type RetrievedTerm = {
  marker: string;
  chunkId: string;
  documentId: string;
  kind: DocumentKind;
  pageNumber: number | null;
  content: string;
};

export type Clarification = {
  question: string;
  answer: string;
};

export type LetterDraft = {
  subject: string;
  body: string;
  isLowConfidence: boolean;
  isUserEdited: boolean;
};

export type ApprovalDecision = "approve" | "reject" | "edit";

export type LetterCritique = LetterCritiqueOutput;

export type EligibilityReasonSource = {
  marker: string;
  chunkId: string;
  documentId: string;
  pageNumber: number | null;
};

export type EligibilityReason = {
  statement: string;
  sources: EligibilityReasonSource[];
};

export type EligibilityResult = {
  verdict: Eligibility;
  reasons: EligibilityReason[];
  missingInformation: string[];
  suggestedQuestion: string | null;
};

export type ConfirmedFinding = {
  roomName: string;
  area: string;
  description: string;
  severity: string;
  userNote: string | null;
};

export type ComparedRoom = {
  roomName: string;
  moveInPhotoDate: string | null;
  moveOutPhotoDate: string | null;
  confirmedFindings: number;
};

export type PhotoEvidence = {
  comparedRooms: ComparedRoom[];
  confirmedFindings: ConfirmedFinding[];
};

export type ClaimContext = {
  senderName: string | null;
  item: ClaimItemContext | null;
  case: ClaimCaseContext | null;
  documents: ClaimDocumentContext[];
  photoEvidence: PhotoEvidence | null;
};

export type ClaimFacts = {
  today: string;
  item: ItemDateFacts | null;
  lease: {
    leaseStart: string | null;
    leaseEnd: string | null;
    daysSinceLeaseEnd: number | null;
    depositAmountMinor: number | null;
    currency: string;
  } | null;
};

import { lastValue } from "../state-helpers";

export const ClaimState = Annotation.Root({
  claimId: Annotation<string>(),
  userId: Annotation<string>(),
  claimType: Annotation<ClaimType>(),
  issueDescription: Annotation<string>(),
  context: lastValue<ClaimContext | null>(() => null),
  facts: lastValue<ClaimFacts | null>(() => null),
  issueAnalysis: lastValue<IssueAnalysis | null>(() => null),
  retrievedTerms: lastValue<RetrievedTerm[]>(() => []),
  eligibility: lastValue<EligibilityResult | null>(() => null),
  clarifications: Annotation<Clarification[]>({
    reducer: (current, update) => [...current, ...update],
    default: () => [],
  }),
  clarifyCount: lastValue<number>(() => 0),
  explanation: lastValue<IneligibleExplanation | null>(() => null),
  draft: lastValue<LetterDraft | null>(() => null),
  critique: lastValue<LetterCritique | null>(() => null),
  redraftCount: lastValue<number>(() => 0),
  decision: lastValue<ApprovalDecision | null>(() => null),
  finalBody: lastValue<string | null>(() => null),
});

export type ClaimStateType = typeof ClaimState.State;
export type ClaimStateUpdate = typeof ClaimState.Update;
