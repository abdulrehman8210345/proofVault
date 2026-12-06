import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind } from "@/generated/prisma/enums";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  CRITIQUE_LETTER_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/critique-letter.prompt";
import { letterCritiqueSchema } from "@/server/ai/schemas/letter-critique.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { ClaimStateType, ClaimStateUpdate, LetterCritique } from "../claim.state";
import { findUnsupportedFigures } from "../letter-checks";
import { buildLetterInput } from "../letter-input";
import { claimRunSubject } from "../run-subject";

const logger = createLogger({ module: "critique-letter-node" });

export function mergeCritique(
  modelVerdict: LetterCritique,
  unsupportedFigures: string[],
): LetterCritique {
  const figureIssues = unsupportedFigures.map((figure) => ({
    statement: figure,
    problem: "This number does not appear in the verified facts, documents or answers.",
  }));
  const issues = [...modelVerdict.issues, ...figureIssues];

  return { verdict: modelVerdict.verdict === "FAIL" || issues.length > 0 ? "FAIL" : "PASS", issues };
}

export async function critiqueLetter(state: ClaimStateType): Promise<ClaimStateUpdate> {
  if (!state.draft) throw new Error("critique-letter ran before draft-letter");

  const { request, allowedText } = buildLetterInput(state);
  const message = `${request}\n\nLETTER:\n<letter>\n${state.draft.body}\n</letter>`;

  try {
    const modelVerdict = await invokeStructured({
      tier: "reasoning",
      schema: letterCritiqueSchema,
      schemaName: "letter_critique",
      messages: [new SystemMessage(CRITIQUE_LETTER_SYSTEM_PROMPT), new HumanMessage(message)],
      kind: AiRunKind.CRITIQUE,
      promptVersion: PROMPT_VERSION,
      subject: claimRunSubject(state),
    });

    return {
      critique: mergeCritique(modelVerdict, findUnsupportedFigures(state.draft.body, allowedText)),
    };
  } catch (error) {
    logger.error({ err: error, event: "ai.critique_letter_failed" }, "Letter critique failed");
    throw new ProviderError();
  }
}
