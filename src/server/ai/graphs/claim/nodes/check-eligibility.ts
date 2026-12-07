import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind, ClaimType, Eligibility } from "@/generated/prisma/enums";
import { MAX_ISSUE_DESCRIPTION_CHARACTERS } from "@/lib/validators/claim.schema";
import { wrapUntrustedDocument } from "@/server/ai/guardrails/sanitize-document-text";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  ELIGIBILITY_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/eligibility-reasoning.prompt";
import { formatContext } from "@/server/ai/prompts/answer-with-citations.prompt";
import {
  eligibilityAssessmentSchema,
  type EligibilityAssessment,
} from "@/server/ai/schemas/eligibility.schema";
import type { IssueAnalysis } from "@/server/ai/schemas/issue-analysis.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type {
  ClaimStateType,
  ClaimStateUpdate,
  EligibilityResult,
  RetrievedTerm,
} from "../claim.state";
import { formatAnswers } from "../letter-input";
import { claimRunSubject } from "../run-subject";

const logger = createLogger({ module: "check-eligibility-node" });

const MAX_REASONS = 6;
const MAX_MISSING_INFORMATION = 5;
const NO_SUPPORT_MESSAGE = "No supporting terms were found in your documents.";
const NO_SUPPORT_QUESTION =
  "Do you have the warranty or return terms for this? Upload them and link them to the item.";
const DEDUCTION_AMOUNT_MESSAGE = "Which deductions the landlord can fairly make for the confirmed findings.";
const DEDUCTION_QUESTION =
  "Did your landlord list the deductions and what each one cost? If so, tell us what they said.";
const UNCLEAR_ISSUE_MESSAGE = "A clear description of what is wrong.";
const UNCLEAR_ISSUE_QUESTION = "What exactly is wrong, and when did it start?";

export function resolveEligibility(
  assessment: EligibilityAssessment,
  terms: RetrievedTerm[],
  issueCategory: IssueAnalysis["category"] | undefined,
): EligibilityResult {
  const termByMarker = new Map(terms.map((term) => [term.marker, term]));

  const reasons = assessment.reasons.slice(0, MAX_REASONS).map((reason) => ({
    statement: reason.statement.trim(),
    sources: [...new Set(reason.sourceMarkers)].flatMap((marker) => {
      const term = termByMarker.get(marker);
      return term
        ? [
            {
              marker,
              chunkId: term.chunkId,
              documentId: term.documentId,
              pageNumber: term.pageNumber,
            },
          ]
        : [];
    }),
  }));

  const missingInformation = assessment.missingInformation.slice(0, MAX_MISSING_INFORMATION);
  const suggestedQuestion = assessment.suggestedQuestionForUser?.trim() || null;
  const hasDocumentSupport = reasons.some((reason) => reason.sources.length > 0);

  if (assessment.verdict === Eligibility.ELIGIBLE && issueCategory === "UNCLEAR") {
    return {
      verdict: Eligibility.UNCERTAIN,
      reasons,
      missingInformation: [UNCLEAR_ISSUE_MESSAGE, ...missingInformation].slice(0, MAX_MISSING_INFORMATION),
      suggestedQuestion: suggestedQuestion ?? UNCLEAR_ISSUE_QUESTION,
    };
  }

  if (assessment.verdict === Eligibility.ELIGIBLE && !hasDocumentSupport) {
    return {
      verdict: Eligibility.UNCERTAIN,
      reasons,
      missingInformation: [NO_SUPPORT_MESSAGE, ...missingInformation].slice(0, MAX_MISSING_INFORMATION),
      suggestedQuestion: suggestedQuestion ?? NO_SUPPORT_QUESTION,
    };
  }

  return {
    verdict: assessment.verdict,
    reasons,
    missingInformation,
    suggestedQuestion: assessment.verdict === Eligibility.UNCERTAIN ? suggestedQuestion : null,
  };
}

function buildRequest(state: ClaimStateType): string {
  const { context, facts, issueAnalysis, retrievedTerms } = state;
  const answers = formatAnswers(state);

  const sources =
    retrievedTerms.length > 0
      ? formatContext(
          retrievedTerms.map((term) => ({
            marker: term.marker,
            label: term.kind,
            pageNumber: term.pageNumber,
            content: term.content,
          })),
        )
      : "<context>\nNo sources were found.\n</context>";

  return [
    `Claim type: ${state.claimType}`,
    `Problem category (from a first reading): ${issueAnalysis?.category ?? "UNCLEAR"}`,
    `Person's description:\n${wrapUntrustedDocument(state.issueDescription, MAX_ISSUE_DESCRIPTION_CHARACTERS)}`,
    `FACTS (computed by code):\n${JSON.stringify(
      { facts, item: context?.item, case: context?.case, photoEvidence: context?.photoEvidence ?? undefined },
      null,
      2,
    )}`,
    `SOURCES:\n${sources}`,
    answers ? `Extra answers from the person:\n${answers}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function checkEligibility(state: ClaimStateType): Promise<ClaimStateUpdate> {
  if (!state.context || !state.facts) {
    throw new Error("check-eligibility ran before load-context and compute-facts");
  }

  try {
    const assessment = await invokeStructured({
      tier: "reasoning",
      schema: eligibilityAssessmentSchema,
      schemaName: "eligibility_assessment",
      messages: [new SystemMessage(ELIGIBILITY_SYSTEM_PROMPT), new HumanMessage(buildRequest(state))],
      kind: AiRunKind.ELIGIBILITY,
      promptVersion: PROMPT_VERSION,
      subject: claimRunSubject(state),
    });

    const issueCategory = state.clarifications.length === 0 ? state.issueAnalysis?.category : undefined;

    const resolved = resolveEligibility(assessment, state.retrievedTerms, issueCategory);
    const hasConfirmedFindings = (state.context.photoEvidence?.confirmedFindings.length ?? 0) > 0;

    if (resolved.verdict === Eligibility.NOT_ELIGIBLE && state.claimType === ClaimType.DEPOSIT_DISPUTE && hasConfirmedFindings) {
      return {
        eligibility: {
          ...resolved,
          verdict: Eligibility.UNCERTAIN,
          missingInformation: [DEDUCTION_AMOUNT_MESSAGE, ...resolved.missingInformation].slice(0, MAX_MISSING_INFORMATION),
          suggestedQuestion: state.clarifications.length === 0 ? DEDUCTION_QUESTION : null,
        },
      };
    }

    return { eligibility: resolved };
  } catch (error) {
    logger.error({ err: error, event: "ai.eligibility_failed" }, "Eligibility check failed");
    throw new ProviderError();
  }
}
