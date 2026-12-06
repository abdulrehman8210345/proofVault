import "server-only";

import { END, START, StateGraph } from "@langchain/langgraph";
import type { BaseCheckpointSaver } from "@langchain/langgraph";

import { getCheckpointer } from "../checkpointer";
import { ClaimState } from "./claim.state";
import { checkEligibility } from "./nodes/check-eligibility";
import { classifyIssue } from "./nodes/classify-issue";
import { computeFacts } from "./nodes/compute-facts";
import { loadContext } from "./nodes/load-context";
import { retrieveTerms } from "./nodes/retrieve-terms";

function buildClaimGraph(checkpointer: BaseCheckpointSaver) {
  return new StateGraph(ClaimState)
    .addNode("load-context", loadContext)
    .addNode("compute-facts", computeFacts)
    .addNode("classify-issue", classifyIssue)
    .addNode("retrieve-terms", retrieveTerms)
    .addNode("check-eligibility", checkEligibility)
    .addEdge(START, "load-context")
    .addEdge("load-context", "compute-facts")
    .addEdge("compute-facts", "classify-issue")
    .addEdge("classify-issue", "retrieve-terms")
    .addEdge("retrieve-terms", "check-eligibility")
    .addEdge("check-eligibility", END)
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
