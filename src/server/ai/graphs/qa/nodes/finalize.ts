import "server-only";

import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import type { AskGrounding } from "@/generated/prisma/enums";
import type { AnswerCitation } from "@/server/ai/citations";
import { resolveCitations } from "@/server/ai/citations";
import { NOT_FOUND_ANSWER } from "@/server/ai/guardrails/disclaimers";
import type { Groundedness } from "@/server/ai/schemas/groundedness.schema";

import { emit } from "../emit";
import type { QaStateType, QaStateUpdate } from "../qa.state";

type GroundingInput = {
  groundedness: Groundedness | null;
  citationCount: number;
  hasFacts: boolean;
};

export function decideGrounding({
  groundedness,
  citationCount,
  hasFacts,
}: GroundingInput): AskGrounding {
  if (groundedness?.verdict === "UNSUPPORTED") return "NOT_FOUND";
  if (groundedness?.verdict === "PARTLY_SUPPORTED") return "PARTIAL";

  return citationCount > 0 || hasFacts ? "GROUNDED" : "PARTIAL";
}

function withUnverifiedNote(answer: string, claims: string[]): string {
  if (claims.length === 0) return answer;
  return `${answer}\n\nI could not verify this from your documents: ${claims.join("; ")}`;
}

export function finalizeAnswer(state: QaStateType, config: LangGraphRunnableConfig): QaStateUpdate {
  const { answer, citations } = resolveCitations(state.answer, state.sources);
  const grounding: AskGrounding =
    state.isNotFoundAnswer || state.answer === ""
      ? "NOT_FOUND"
      : decideGrounding({
          groundedness: state.groundedness,
          citationCount: citations.length,
          hasFacts: state.dateFacts.length > 0,
        });

  const isNotFound = grounding === "NOT_FOUND";
  const finalCitations: AnswerCitation[] = isNotFound ? [] : citations;
  const finalAnswer = isNotFound
    ? NOT_FOUND_ANSWER
    : grounding === "PARTIAL"
      ? withUnverifiedNote(answer, state.groundedness?.unsupportedClaims ?? [])
      : answer;

  emit(config, { type: "citations", citations: finalCitations });
  emit(config, { type: "grounding", grounding });
  emit(config, {
    type: "done",
    answer: finalAnswer,
    citations: finalCitations,
    grounding,
    aiRunId: state.aiRunId,
  });

  return {};
}
