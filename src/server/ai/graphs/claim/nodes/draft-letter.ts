import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind, Eligibility } from "@/generated/prisma/enums";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  DRAFT_LETTER_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/draft-letter.prompt";
import { letterDraftSchema } from "@/server/ai/schemas/letter-draft.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { ClaimStateType, ClaimStateUpdate } from "../claim.state";
import { buildLetterInput } from "../letter-input";
import { claimRunSubject } from "../run-subject";

const logger = createLogger({ module: "draft-letter-node" });

function reviewerNotesFrom(state: ClaimStateType): string[] {
  if (state.critique?.verdict !== "FAIL") return [];
  return state.critique.issues.map((issue) => `"${issue.statement}": ${issue.problem}`);
}

export async function draftLetter(state: ClaimStateType): Promise<ClaimStateUpdate> {
  const { eligibility, facts } = state;
  if (!eligibility || !facts) throw new Error("draft-letter ran before check-eligibility");

  const reviewerNotes = reviewerNotesFrom(state);
  const { request } = buildLetterInput(state, reviewerNotes);

  try {
    const letter = await invokeStructured({
      tier: "reasoning",
      schema: letterDraftSchema,
      schemaName: "letter_draft",
      messages: [new SystemMessage(DRAFT_LETTER_SYSTEM_PROMPT), new HumanMessage(request)],
      kind: AiRunKind.DRAFT,
      promptVersion: PROMPT_VERSION,
      subject: claimRunSubject(state),
    });

    return {
      draft: {
        subject: letter.subject.trim(),
        body: letter.body.trim(),
        isLowConfidence: eligibility.verdict === Eligibility.UNCERTAIN,
        isUserEdited: false,
      },
      redraftCount: reviewerNotes.length > 0 ? state.redraftCount + 1 : state.redraftCount,
    };
  } catch (error) {
    logger.error({ err: error, event: "ai.draft_letter_failed" }, "Letter drafting failed");
    throw new ProviderError();
  }
}
