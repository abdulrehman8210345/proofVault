import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { AiRunKind } from "@/generated/prisma/enums";
import { ASK_STEP_TIMEOUT_MS } from "@/lib/constants";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  GROUNDEDNESS_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/groundedness-check.prompt";
import { groundednessSchema } from "@/server/ai/schemas/groundedness.schema";
import { createLogger } from "@/server/logger";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";
import { formatFacts } from "./generate-answer";

const logger = createLogger({ module: "check-groundedness-node" });

const MAX_SOURCE_CHARACTERS = 700;

function formatSources(state: QaStateType): string {
  const blocks = state.sources.map(
    ({ marker, hit }) => `[${marker}] ${hit.content.slice(0, MAX_SOURCE_CHARACTERS)}`,
  );
  return `<context>\n${blocks.join("\n\n") || "No sources."}\n</context>`;
}

export async function checkGroundedness(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  if (state.isNotFoundAnswer) return { groundedness: null };

  emit(config, { type: "status", message: "Double-checking the answer…" });

  const facts = formatFacts(state);
  const request = [
    `<answer>\n${state.answer}\n</answer>`,
    `SOURCES:\n${formatSources(state)}`,
    facts ? `FACTS (computed by code):\n${facts}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const groundedness = await invokeStructured({
      tier: "fast",
      schema: groundednessSchema,
      schemaName: "groundedness",
      messages: [new SystemMessage(GROUNDEDNESS_SYSTEM_PROMPT), new HumanMessage(request)],
      kind: AiRunKind.QA,
      promptVersion: PROMPT_VERSION,
      subject: state.subject,
      timeoutMs: ASK_STEP_TIMEOUT_MS,
    });

    return { groundedness };
  } catch (error) {
    logger.warn(
      { err: error, event: "ai.check_groundedness_failed" },
      "Groundedness check failed, using the citation rule instead",
    );
    return { groundedness: null };
  }
}
