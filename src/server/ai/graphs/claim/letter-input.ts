import "server-only";

import { ClaimType } from "@/generated/prisma/enums";
import { formatMinorUnits } from "@/lib/money";
import { MAX_ISSUE_DESCRIPTION_CHARACTERS } from "@/lib/validators/claim.schema";
import { wrapUntrustedDocument } from "@/server/ai/guardrails/sanitize-document-text";
import { formatContext } from "@/server/ai/prompts/answer-with-citations.prompt";

import type { ClaimStateType } from "./claim.state";

const MAX_ANSWER_CHARACTERS = 1000;

export type LetterInput = {
  request: string;
  allowedText: string;
};

function describeRecipient(state: ClaimStateType): string | null {
  const { context, claimType } = state;
  if (claimType === ClaimType.DEPOSIT_DISPUTE) return context?.case?.counterpartyName ?? null;
  return context?.item?.merchant ?? null;
}

function describeSubjectFacts(state: ClaimStateType) {
  const { context } = state;

  return {
    item: context?.item && {
      ...context.item,
      price: context.item.priceMinor === null ? null : formatMinorUnits(context.item.priceMinor, context.item.currency),
    },
    rental: context?.case && {
      ...context.case,
      deposit:
        context.case.depositAmountMinor === null
          ? null
          : formatMinorUnits(context.case.depositAmountMinor, context.case.currency),
    },
  };
}

export function formatAnswers(state: Pick<ClaimStateType, "clarifications">): string {
  if (state.clarifications.length === 0) return "";

  const lines = state.clarifications.map(
    ({ question, answer }) => `Question: ${question}\nAnswer: ${answer}`,
  );
  return `<answers>\n${lines.join("\n\n").slice(0, MAX_ANSWER_CHARACTERS * 2)}\n</answers>`;
}

export function buildLetterInput(state: ClaimStateType, reviewerNotes: string[] = []): LetterInput {
  const { eligibility, facts, issueAnalysis, retrievedTerms, context } = state;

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

  const factsJson = JSON.stringify(
    { facts, ...describeSubjectFacts(state), photoEvidence: context?.photoEvidence ?? undefined },
    null,
    2,
  );
  const issue = wrapUntrustedDocument(state.issueDescription, MAX_ISSUE_DESCRIPTION_CHARACTERS);
  const answers = formatAnswers(state);
  const evidence = (context?.documents ?? []).map((document) => document.filename);
  const recipient = describeRecipient(state);
  const reasons = (eligibility?.reasons ?? []).map((reason) => `- ${reason.statement}`).join("\n");

  const sections = [
    `Claim type: ${state.claimType}`,
    `Remedy to ask for: ${issueAnalysis?.plausibleRemedy ?? "NONE"}`,
    `Assessment: ${eligibility?.verdict ?? "UNCERTAIN"}\n${reasons}`,
    `Sender name: ${context?.senderName ?? "not given"}`,
    `Recipient name: ${recipient ?? "not given"}`,
    `FACTS (computed by code):\n${factsJson}`,
    `SOURCES:\n${sources}`,
    `The person's description:\n${issue}`,
    answers ? `Extra answers from the person:\n${answers}` : "",
    `EVIDENCE (documents to be attached):\n${evidence.length > 0 ? evidence.join("\n") : "none"}`,
    reviewerNotes.length > 0
      ? `REVIEWER NOTES (fix all of these):\n${reviewerNotes.map((note) => `- ${note}`).join("\n")}`
      : "",
  ];

  const allowedText = [
    factsJson,
    ...retrievedTerms.map((term) => term.content),
    state.issueDescription,
    ...state.clarifications.map(({ question, answer }) => `${question} ${answer}`),
    ...evidence,
    context?.senderName ?? "",
    recipient ?? "",
  ].join("\n");

  return { request: sections.filter(Boolean).join("\n\n"), allowedText };
}
