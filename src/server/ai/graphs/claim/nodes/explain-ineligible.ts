import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind } from "@/generated/prisma/enums";
import { MAX_ISSUE_DESCRIPTION_CHARACTERS } from "@/lib/validators/claim.schema";
import { wrapUntrustedDocument } from "@/server/ai/guardrails/sanitize-document-text";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  EXPLAIN_INELIGIBLE_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/explain-ineligible.prompt";
import { ineligibleExplanationSchema } from "@/server/ai/schemas/ineligible-explanation.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { ClaimStateType, ClaimStateUpdate } from "../claim.state";
import { claimRunSubject } from "../run-subject";

const logger = createLogger({ module: "explain-ineligible-node" });

const MAX_ALTERNATIVES = 3;

export async function explainIneligible(state: ClaimStateType): Promise<ClaimStateUpdate> {
  const { eligibility, facts } = state;
  if (!eligibility || !facts) throw new Error("explain-ineligible ran before check-eligibility");

  const request = [
    `Claim type: ${state.claimType}`,
    `Assessment reasons:\n${eligibility.reasons.map((reason) => `- ${reason.statement}`).join("\n")}`,
    `FACTS (computed by code):\n${JSON.stringify(facts, null, 2)}`,
    `The person's description:\n${wrapUntrustedDocument(state.issueDescription, MAX_ISSUE_DESCRIPTION_CHARACTERS)}`,
  ].join("\n\n");

  try {
    const explanation = await invokeStructured({
      tier: "fast",
      schema: ineligibleExplanationSchema,
      schemaName: "ineligible_explanation",
      messages: [new SystemMessage(EXPLAIN_INELIGIBLE_SYSTEM_PROMPT), new HumanMessage(request)],
      kind: AiRunKind.DRAFT,
      promptVersion: PROMPT_VERSION,
      subject: claimRunSubject(state),
    });

    return {
      explanation: {
        summary: explanation.summary.trim(),
        alternatives: explanation.alternatives.slice(0, MAX_ALTERNATIVES),
      },
    };
  } catch (error) {
    logger.error({ err: error, event: "ai.explain_ineligible_failed" }, "Explanation failed");
    throw new ProviderError();
  }
}
