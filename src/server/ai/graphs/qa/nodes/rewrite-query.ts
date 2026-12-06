import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { AiRunKind } from "@/generated/prisma/enums";
import { ASK_STEP_TIMEOUT_MS } from "@/lib/constants";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  PROMPT_VERSION,
  REWRITE_QUERY_SYSTEM_PROMPT,
} from "@/server/ai/prompts/rewrite-query.prompt";
import { queryRewriteSchema } from "@/server/ai/schemas/query-rewrite.schema";
import { createLogger } from "@/server/logger";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";

const logger = createLogger({ module: "rewrite-query-node" });

export async function rewriteQuery(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  emit(config, { type: "status", message: "Trying a different search…" });

  const question = state.standaloneQuestion || state.question;

  try {
    const rewrite = await invokeStructured({
      tier: "fast",
      schema: queryRewriteSchema,
      schemaName: "query_rewrite",
      messages: [
        new SystemMessage(REWRITE_QUERY_SYSTEM_PROMPT),
        new HumanMessage(`Question: ${question}\nFailed search: ${state.searchQuery}`),
      ],
      kind: AiRunKind.QA,
      promptVersion: PROMPT_VERSION,
      subject: state.subject,
      timeoutMs: ASK_STEP_TIMEOUT_MS,
    });

    return { searchQuery: rewrite.query.trim() || question, rewriteCount: state.rewriteCount + 1 };
  } catch (error) {
    logger.warn({ err: error, event: "ai.rewrite_query_failed" }, "Query rewrite failed");
    return { searchQuery: question, rewriteCount: state.rewriteCount + 1 };
  }
}
