import "server-only";

import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";

import { COMPARISON_MAX_CONCURRENCY } from "@/lib/constants";
import { getComparisonGraph } from "@/server/ai/graphs/comparison/comparison.graph";

const GRAPH_RECURSION_LIMIT = 25;

export async function runComparisonWorkflow(
  userId: string,
  caseId: string,
  comparisonIds: string[],
): Promise<void> {
  try {
    await getComparisonGraph().invoke(
      { userId, caseId, comparisonIds },
      {
        maxConcurrency: COMPARISON_MAX_CONCURRENCY,
        recursionLimit: GRAPH_RECURSION_LIMIT,
        runName: "photo-comparison",
        tags: ["comparison"],
        metadata: { caseId },
      },
    );
  } finally {
    await awaitAllCallbacks();
  }
}
