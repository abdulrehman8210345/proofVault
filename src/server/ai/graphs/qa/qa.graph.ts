import "server-only";

import { END, START, StateGraph } from "@langchain/langgraph";

import { analyzeQuery } from "./nodes/analyze-query";
import { checkGroundedness } from "./nodes/check-groundedness";
import { finalizeAnswer } from "./nodes/finalize";
import { generateAnswer } from "./nodes/generate-answer";
import { gradeDocuments } from "./nodes/grade-documents";
import { lookupFacts } from "./nodes/lookup-facts";
import { retrieve } from "./nodes/retrieve";
import { rewriteQuery } from "./nodes/rewrite-query";
import { routeAfterGrading } from "./qa.routing";
import { QaState } from "./qa.state";

function buildQaGraph() {
  return new StateGraph(QaState)
    .addNode("analyze-query", analyzeQuery)
    .addNode("lookup-facts", lookupFacts)
    .addNode("retrieve", retrieve)
    .addNode("grade-documents", gradeDocuments)
    .addNode("rewrite-query", rewriteQuery)
    .addNode("generate-answer", generateAnswer)
    .addNode("check-groundedness", checkGroundedness)
    .addNode("finalize", finalizeAnswer)
    .addEdge(START, "analyze-query")
    .addEdge("analyze-query", "lookup-facts")
    .addEdge("lookup-facts", "retrieve")
    .addEdge("retrieve", "grade-documents")
    .addConditionalEdges("grade-documents", routeAfterGrading, [
      "generate-answer",
      "rewrite-query",
      "finalize",
    ])
    .addEdge("rewrite-query", "retrieve")
    .addEdge("generate-answer", "check-groundedness")
    .addEdge("check-groundedness", "finalize")
    .addEdge("finalize", END)
    .compile();
}

export type QaGraph = ReturnType<typeof buildQaGraph>;

let qaGraph: QaGraph | null = null;

export function getQaGraph(): QaGraph {
  qaGraph ??= buildQaGraph();
  return qaGraph;
}
