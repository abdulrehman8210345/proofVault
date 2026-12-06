import { END } from "@langchain/langgraph";

import { Eligibility } from "@/generated/prisma/enums";
import { MAX_CLARIFICATIONS, MAX_REDRAFTS } from "@/lib/constants";

import type { ClaimStateType } from "./claim.state";

export type AfterEligibility = "draft-letter" | "ask-user" | "explain-ineligible";
export type AfterCritique = "draft-letter" | typeof END;

export function routeAfterEligibility(state: ClaimStateType): AfterEligibility {
  const verdict = state.eligibility?.verdict;

  if (verdict === Eligibility.NOT_ELIGIBLE) return "explain-ineligible";
  if (verdict === Eligibility.UNCERTAIN && state.clarifyCount < MAX_CLARIFICATIONS) {
    return "ask-user";
  }
  return "draft-letter";
}

export function routeAfterCritique(state: ClaimStateType): AfterCritique {
  const shouldRedraft = state.critique?.verdict === "FAIL" && state.redraftCount < MAX_REDRAFTS;
  return shouldRedraft ? "draft-letter" : END;
}
