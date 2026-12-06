import "server-only";

import { END, START, StateGraph } from "@langchain/langgraph";
import type { BaseCheckpointSaver } from "@langchain/langgraph";

import { getCheckpointer } from "../checkpointer";
import { routeAfterApproval, routeAfterCritique, routeAfterEligibility } from "./claim.routing";
import { ClaimState } from "./claim.state";
import { askUser } from "./nodes/ask-user";
import { checkEligibility } from "./nodes/check-eligibility";
import { classifyIssue } from "./nodes/classify-issue";
import { computeFacts } from "./nodes/compute-facts";
import { critiqueLetter } from "./nodes/critique-letter";
import { draftLetter } from "./nodes/draft-letter";
import { explainIneligible } from "./nodes/explain-ineligible";
import { finalizeClaim } from "./nodes/finalize";
import { humanApproval } from "./nodes/human-approval";
import { loadContext } from "./nodes/load-context";
import { retrieveTerms } from "./nodes/retrieve-terms";

function buildClaimGraph(checkpointer: BaseCheckpointSaver) {
  return new StateGraph(ClaimState)
    .addNode("load-context", loadContext)
    .addNode("compute-facts", computeFacts)
    .addNode("classify-issue", classifyIssue)
    .addNode("retrieve-terms", retrieveTerms)
    .addNode("check-eligibility", checkEligibility)
    .addNode("ask-user", askUser)
    .addNode("explain-ineligible", explainIneligible)
    .addNode("draft-letter", draftLetter)
    .addNode("critique-letter", critiqueLetter)
    .addNode("human-approval", humanApproval)
    .addNode("finalize", finalizeClaim)
    .addEdge(START, "load-context")
    .addEdge("load-context", "compute-facts")
    .addEdge("compute-facts", "classify-issue")
    .addEdge("classify-issue", "retrieve-terms")
    .addEdge("retrieve-terms", "check-eligibility")
    .addConditionalEdges("check-eligibility", routeAfterEligibility, [
      "draft-letter",
      "ask-user",
      "explain-ineligible",
    ])
    .addEdge("ask-user", "retrieve-terms")
    .addEdge("explain-ineligible", END)
    .addEdge("draft-letter", "critique-letter")
    .addConditionalEdges("critique-letter", routeAfterCritique, ["draft-letter", "human-approval"])
    .addConditionalEdges("human-approval", routeAfterApproval, [
      "finalize",
      "critique-letter",
      END,
    ])
    .addEdge("finalize", END)
    .compile({ checkpointer });
}

export type ClaimGraph = ReturnType<typeof buildClaimGraph>;

let claimGraphPromise: Promise<ClaimGraph> | null = null;

export function getClaimGraph(): Promise<ClaimGraph> {
  claimGraphPromise ??= getCheckpointer()
    .then(buildClaimGraph)
    .catch((error: unknown) => {
      claimGraphPromise = null;
      throw error;
    });

  return claimGraphPromise;
}
