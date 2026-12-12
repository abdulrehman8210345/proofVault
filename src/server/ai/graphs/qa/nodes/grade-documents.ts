import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { AiRunKind } from "@/generated/prisma/enums";
import { ASK_STEP_TIMEOUT_MS } from "@/lib/constants";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  GRADE_RELEVANCE_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/grade-relevance.prompt";
import { relevanceGradeSchema } from "@/server/ai/schemas/relevance-grade.schema";
import { createLogger } from "@/server/logger";
import type { SearchHit } from "@/server/modules/search/search.service";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";

const logger = createLogger({ module: "grade-documents-node" });

const MAX_PASSAGE_CHARACTERS = 1400;

function formatPassages(hits: SearchHit[]): string {
  const passages = hits.map(
    (hit, index) => `[${index + 1}] ${hit.content.slice(0, MAX_PASSAGE_CHARACTERS)}`,
  );
  return `<passages>\n${passages.join("\n\n")}\n</passages>`;
}

export async function gradeDocuments(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  const { retrieved } = state;
  if (retrieved.length === 0) return { relevant: [] };

  emit(config, { type: "status", message: "Checking which passages help…" });

  try {
    const grade = await invokeStructured({
      tier: "fast",
      schema: relevanceGradeSchema,
      schemaName: "relevance_grade",
      messages: [
        new SystemMessage(GRADE_RELEVANCE_SYSTEM_PROMPT),
        new HumanMessage(
          `Question: ${state.standaloneQuestion || state.question}\n\n${formatPassages(retrieved)}`,
        ),
      ],
      kind: AiRunKind.QA,
      promptVersion: PROMPT_VERSION,
      subject: state.subject,
      timeoutMs: ASK_STEP_TIMEOUT_MS,
    });

    const chosen = [...new Set(grade.relevantNumbers)].flatMap((number) => {
      const hit = retrieved[number - 1];
      return hit ? [hit] : [];
    });

    return { relevant: chosen };
  } catch (error) {
    logger.warn(
      { err: error, event: "ai.grade_documents_failed" },
      "Grading failed, keeping every retrieved passage",
    );
    return { relevant: retrieved };
  }
}
