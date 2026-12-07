import "server-only";

import { failComparisons } from "@/server/modules/cases/comparisons.service";
import { runComparisonWorkflow } from "@/server/modules/cases/comparisons.workflow";

import { inngest } from "../client";
import { comparisonRequested, comparisonRequestedSchema } from "../events";
import { nonRetriableOnClientError } from "../non-retriable";

const COMPARISON_FAILURE_REASON = "The comparison could not be completed. Please try again.";

export const runComparisonGraph = inngest.createFunction(
  {
    id: "run-comparison-graph",
    triggers: [comparisonRequested],
    concurrency: { limit: 1, key: "event.data.caseId" },
    retries: 3,
    onFailure: async ({ event }) => {
      const { userId, comparisonIds } = comparisonRequestedSchema.parse(event.data.event.data);
      await failComparisons(userId, comparisonIds, COMPARISON_FAILURE_REASON);
    },
  },
  async ({ event, step }) => {
    const { caseId, userId, comparisonIds } = event.data;

    await step.run("run-graph", () =>
      nonRetriableOnClientError(() => runComparisonWorkflow(userId, caseId, comparisonIds)),
    );

    return { caseId, comparisonCount: comparisonIds.length };
  },
);
