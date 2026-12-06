import "server-only";

import { interrupt } from "@langchain/langgraph";

import type { ClaimStateType, ClaimStateUpdate } from "../claim.state";

const DEFAULT_QUESTION = "Can you tell us a bit more about what happened, and when it started?";

export type ClarificationRequest = { question: string };

export function askUser(state: ClaimStateType): ClaimStateUpdate {
  const question = state.eligibility?.suggestedQuestion ?? DEFAULT_QUESTION;

  const answer = interrupt<ClarificationRequest, string>({ question });

  return {
    clarifications: [{ question, answer }],
    clarifyCount: state.clarifyCount + 1,
  };
}
