import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { toCalendarString } from "@/lib/deadlines";
import { getUserToday } from "@/server/modules/users/user-today";
import { KIND_LABELS } from "@/server/ai/chunking/chunk-header";
import { assignMarkers } from "@/server/ai/citations";
import {
  buildAnswerSystemPrompt,
  buildQuestionMessage,
  formatContext,
} from "@/server/ai/prompts/answer-with-citations.prompt";
import { streamAnswerText } from "@/server/ai/streaming/stream-answer-text";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";

export function formatFacts(state: Pick<QaStateType, "dateFacts">): string {
  return state.dateFacts.map((facts) => JSON.stringify(facts)).join("\n");
}

export async function generateAnswer(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  emit(config, { type: "status", message: "Writing the answer…" });

  const sources = assignMarkers(state.relevant);
  const context =
    sources.length > 0
      ? formatContext(
          sources.map(({ marker, hit }) => ({
            marker,
            label: KIND_LABELS[hit.kind],
            pageNumber: hit.pageNumber,
            content: hit.content,
          })),
        )
      : "<context>\nNo sources were found.\n</context>";

  const today = toCalendarString(await getUserToday(state.userId)) ?? "";
  const question = state.standaloneQuestion || state.question;

  const result = await streamAnswerText({
    messages: [
      new SystemMessage(buildAnswerSystemPrompt(today)),
      new HumanMessage(buildQuestionMessage(question, context, formatFacts(state))),
    ],
    subject: state.subject,
    onToken: (text) => emit(config, { type: "token", text }),
  });

  return {
    sources,
    answer: result.text,
    isNotFoundAnswer: result.isNotFound,
    aiRunId: result.aiRunId,
  };
}
