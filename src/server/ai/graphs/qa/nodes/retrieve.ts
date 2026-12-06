import "server-only";

import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { searchDocumentsTool } from "@/server/ai/tools/search-documents.tool";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";

export async function retrieve(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  emit(config, { type: "status", message: "Searching your documents…" });

  const retrieved = await searchDocumentsTool.invoke(
    {
      query: state.searchQuery || state.question,
      itemId: state.scope.type === "ITEM" ? state.scope.id : undefined,
      caseId: state.scope.type === "CASE" ? state.scope.id : undefined,
    },
    { configurable: { userId: state.userId, subject: state.subject } },
  );

  return { retrieved };
}
