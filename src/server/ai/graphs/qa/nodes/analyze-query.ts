import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { AiRunKind } from "@/generated/prisma/enums";
import { ASK_HISTORY_MESSAGES, ASK_STEP_TIMEOUT_MS } from "@/lib/constants";
import { MAX_QUESTION_CHARACTERS } from "@/lib/validators/ask.schema";
import { sanitizeDocumentText } from "@/server/ai/guardrails/sanitize-document-text";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  ANALYZE_QUERY_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/analyze-query.prompt";
import { queryAnalysisSchema } from "@/server/ai/schemas/query-analysis.schema";
import { createLogger } from "@/server/logger";

import { emit } from "../emit";
import type { HistoryMessage, QaStateType, QaStateUpdate } from "../qa.state";

const logger = createLogger({ module: "analyze-query-node" });

const MAX_HISTORY_MESSAGE_CHARACTERS = 400;
const DATE_QUESTION_PATTERN =
  /\b(still|days?( are| is)? left|how many days|time left|expire[sd]?|expiry|until when|how long (is|left)|deadline|valid until|covered now|clos(e|es|ing)|next (week|month)|this (week|month))\b/i;

export function looksLikeDateQuestion(question: string): boolean {
  return DATE_QUESTION_PATTERN.test(question);
}

function formatHistory(history: HistoryMessage[]): string {
  const lines = history
    .slice(-ASK_HISTORY_MESSAGES)
    .map(
      ({ role, content }) =>
        `${role === "USER" ? "Person" : "Assistant"}: ${sanitizeDocumentText(content, MAX_HISTORY_MESSAGE_CHARACTERS)}`,
    );

  return lines.length > 0 ? `<history>\n${lines.join("\n")}\n</history>\n\n` : "";
}

export async function analyzeQuery(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  emit(config, { type: "status", message: "Understanding your question…" });

  const question = sanitizeDocumentText(state.question, MAX_QUESTION_CHARACTERS);
  const request = `${formatHistory(state.history)}<question>\n${question}\n</question>`;

  try {
    const analysis = await invokeStructured({
      tier: "fast",
      schema: queryAnalysisSchema,
      schemaName: "query_analysis",
      messages: [new SystemMessage(ANALYZE_QUERY_SYSTEM_PROMPT), new HumanMessage(request)],
      kind: AiRunKind.QA,
      promptVersion: PROMPT_VERSION,
      subject: state.subject,
      timeoutMs: ASK_STEP_TIMEOUT_MS,
    });

    const standaloneQuestion = analysis.standaloneQuestion.trim() || state.question;
    return {
      standaloneQuestion,
      searchQuery: standaloneQuestion,
      needsDateFacts: analysis.needsDateFacts,
      itemMention: analysis.itemMention?.trim() || null,
    };
  } catch (error) {
    logger.warn(
      { err: error, event: "ai.analyze_query_failed" },
      "Question analysis failed, using the question as written",
    );
    return {
      standaloneQuestion: state.question,
      searchQuery: state.question,
      needsDateFacts: looksLikeDateQuestion(state.question),
      itemMention: null,
    };
  }
}
