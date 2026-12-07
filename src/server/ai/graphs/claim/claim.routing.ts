import { END } from "@langchain/langgraph";

import { Eligibility } from "@/generated/prisma/enums";
import { MAX_CLARIFICATIONS, MAX_REDRAFTS } from "@/lib/constants";

import type { ClaimStateType } from "./claim.state";

export type AfterEligibility = "draft-letter" | "ask-user" | "explain-ineligible";
export type AfterCritique = "draft-letter" | "human-approval";
export type AfterApproval = "finalize" | "critique-letter" | typeof END;

export function routeAfterEligibility(state: ClaimStateType): AfterEligibility {
  const verdict = state.eligibility?.verdict;

  if (verdict === Eligibility.NOT_ELIGIBLE) return "explain-ineligible";
  const hasNewQuestion = Boolean(state.eligibility?.suggestedQuestion) || state.clarifications.length === 0;
  if (verdict === Eligibility.UNCERTAIN && state.clarifyCount < MAX_CLARIFICATIONS && hasNewQuestion) {
    return "ask-user";
  }
  return "draft-letter";
}

export function routeAfterCritique(state: ClaimStateType): AfterCritique {
  const canRedraft =
    state.critique?.verdict === "FAIL" &&
    state.redraftCount < MAX_REDRAFTS &&
    !state.draft?.isUserEdited;

  return canRedraft ? "draft-letter" : "human-approval";
}

export function routeAfterApproval(state: ClaimStateType): AfterApproval {
  if (state.decision === "approve") return "finalize";
  if (state.decision === "edit") return "critique-letter";
  return END;
}
