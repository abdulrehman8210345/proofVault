import "server-only";

import { END, Send, START, StateGraph } from "@langchain/langgraph";

import { CompareRoomInput, ComparisonState, type ComparisonStateType } from "./comparison.state";
import { compareRoom } from "./nodes/compare-room";
import { persistResults } from "./nodes/persist-results";
import { planRooms } from "./nodes/plan-rooms";
import { verifyFindings } from "./nodes/verify-findings";

function fanOutToRooms(state: ComparisonStateType): string | Send[] {
  if (state.plans.length === 0) return "verify-findings";

  return state.plans.map((plan) => new Send("compare-room", { userId: state.userId, plan }));
}

function buildComparisonGraph() {
  return new StateGraph(ComparisonState)
    .addNode("plan-rooms", planRooms)
    .addNode("compare-room", compareRoom, { input: CompareRoomInput })
    .addNode("verify-findings", verifyFindings)
    .addNode("persist-results", persistResults)
    .addEdge(START, "plan-rooms")
    .addConditionalEdges("plan-rooms", fanOutToRooms, ["compare-room", "verify-findings"])
    .addEdge("compare-room", "verify-findings")
    .addEdge("verify-findings", "persist-results")
    .addEdge("persist-results", END)
    .compile();
}

export type ComparisonGraph = ReturnType<typeof buildComparisonGraph>;

let comparisonGraph: ComparisonGraph | null = null;

export function getComparisonGraph(): ComparisonGraph {
  comparisonGraph ??= buildComparisonGraph();
  return comparisonGraph;
}
