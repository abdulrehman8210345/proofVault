import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";

import { AiRunKind, DocumentKind } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { invokeStructured } from "../invoke-structured";
import {
  buildClassifyUserPrompt,
  CLASSIFY_PROMPT_VERSION,
  CLASSIFY_SYSTEM_PROMPT,
} from "../prompts/classify.prompt";
import type { AiRunSubject } from "../track-ai-run";

const MAX_CLASSIFICATION_CHARACTERS = 4000;

const logger = createLogger({ module: "classify-document" });

const classificationSchema = z.object({
  kind: z
    .enum([
      DocumentKind.RECEIPT,
      DocumentKind.INVOICE,
      DocumentKind.WARRANTY_CARD,
      DocumentKind.MANUAL,
      DocumentKind.LEASE,
      DocumentKind.LETTER_PDF,
      DocumentKind.OTHER,
    ])
    .describe("The kind of document."),
  confidence: z.number().describe("How sure you are, from 0 (guessing) to 1 (certain)."),
});

export type DocumentClassification = {
  kind: DocumentKind;
  confidence: number;
};

export async function classifyDocument(
  documentText: string,
  subject: AiRunSubject,
): Promise<DocumentClassification> {
  try {
    const parsed = await invokeStructured({
      tier: "fast",
      schema: classificationSchema,
      schemaName: "document_classification",
      messages: [
        new SystemMessage(CLASSIFY_SYSTEM_PROMPT),
        new HumanMessage(
          buildClassifyUserPrompt(documentText.slice(0, MAX_CLASSIFICATION_CHARACTERS)),
        ),
      ],
      kind: AiRunKind.CLASSIFY,
      promptVersion: CLASSIFY_PROMPT_VERSION,
      subject,
    });

    return { kind: parsed.kind, confidence: Math.min(1, Math.max(0, parsed.confidence)) };
  } catch (error) {
    logger.error({ err: error, event: "ai.classification_failed" }, "Classification failed");
    throw new ProviderError();
  }
}
