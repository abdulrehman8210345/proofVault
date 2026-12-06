import { MAX_QUERY_REWRITES } from "@/lib/constants";

import type { QaStateType } from "./qa.state";

export type AfterGrading = "generate-answer" | "rewrite-query" | "finalize";

export function routeAfterGrading(state: QaStateType): AfterGrading {
  if (state.relevant.length > 0 || state.dateFacts.length > 0) return "generate-answer";
  return state.rewriteCount < MAX_QUERY_REWRITES ? "rewrite-query" : "finalize";
}
