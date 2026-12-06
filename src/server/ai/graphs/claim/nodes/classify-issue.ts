import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind } from "@/generated/prisma/enums";
import { MAX_ISSUE_DESCRIPTION_CHARACTERS } from "@/lib/validators/claim.schema";
import { wrapUntrustedDocument } from "@/server/ai/guardrails/sanitize-document-text";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  CLASSIFY_ISSUE_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/classify-issue.prompt";
import { issueAnalysisSchema } from "@/server/ai/schemas/issue-analysis.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";
import { EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import type { ClaimContext, ClaimStateType, ClaimStateUpdate } from "../claim.state";

const logger = createLogger({ module: "classify-issue-node" });

function describeSubject({ item, case: claimCase }: ClaimContext): string {
  if (item) {
    const maker = item.brand ? ` (${item.brand})` : "";
    return `Item: ${item.name}${maker}`;
  }
  if (claimCase) return `Rental: ${claimCase.title}`;
  return "Subject: not specified";
}

export async function classifyIssue(state: ClaimStateType): Promise<ClaimStateUpdate> {
  if (!state.context) throw new Error("classify-issue ran before load-context");

  const request = [
    `Claim type: ${state.claimType}`,
    describeSubject(state.context),
    wrapUntrustedDocument(state.issueDescription, MAX_ISSUE_DESCRIPTION_CHARACTERS),
  ].join("\n");

  try {
    const analysis = await invokeStructured({
      tier: "fast",
      schema: issueAnalysisSchema,
      schemaName: "issue_analysis",
      messages: [new SystemMessage(CLASSIFY_ISSUE_SYSTEM_PROMPT), new HumanMessage(request)],
      kind: AiRunKind.CLASSIFY,
      promptVersion: PROMPT_VERSION,
      subject: {
        userId: state.userId,
        subjectType: EVIDENCE_SUBJECT.CLAIM,
        subjectId: state.claimId,
      },
    });

    return {
      issueAnalysis: { ...analysis, confidence: Math.min(1, Math.max(0, analysis.confidence)) },
    };
  } catch (error) {
    logger.error({ err: error, event: "ai.issue_classification_failed" }, "Issue classification failed");
    throw new ProviderError();
  }
}
