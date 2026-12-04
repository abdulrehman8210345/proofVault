import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind, type DocumentKind } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { AiRunSubject } from "../ai-runs";
import { wrapUntrustedDocument } from "../guardrails/sanitize-document-text";
import { invokeStructured } from "../invoke-structured";
import {
  CLASSIFY_DOCUMENT_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "../prompts/classify-document.prompt";
import { classificationSchema } from "../schemas/classification.schema";

const MAX_CLASSIFICATION_CHARACTERS = 4000;

const logger = createLogger({ module: "classify-document-chain" });

export type DocumentClassification = {
  kind: DocumentKind;
  confidence: number;
};

export async function classifyDocument(
  documentText: string,
  subject: AiRunSubject,
): Promise<DocumentClassification> {
  try {
    const result = await invokeStructured({
      tier: "fast",
      schema: classificationSchema,
      schemaName: "document_classification",
      messages: [
        new SystemMessage(CLASSIFY_DOCUMENT_SYSTEM_PROMPT),
        new HumanMessage(wrapUntrustedDocument(documentText, MAX_CLASSIFICATION_CHARACTERS)),
      ],
      kind: AiRunKind.CLASSIFY,
      promptVersion: PROMPT_VERSION,
      subject,
    });

    return { kind: result.kind, confidence: Math.min(1, Math.max(0, result.confidence)) };
  } catch (error) {
    logger.error({ err: error, event: "ai.classification_failed" }, "Classification failed");
    throw new ProviderError();
  }
}
