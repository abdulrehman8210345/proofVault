import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type { z } from "zod";

import { AiRunKind, DocumentKind } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import type { AiRunSubject } from "../ai-runs";
import {
  normalizeLease,
  normalizeReceipt,
  normalizeWarranty,
  type NormalizedExtraction,
} from "../extraction/normalize-extraction";
import { wrapUntrustedDocument } from "../guardrails/sanitize-document-text";
import { invokeStructured } from "../invoke-structured";
import {
  EXTRACT_LEASE_SYSTEM_PROMPT,
  PROMPT_VERSION as LEASE_PROMPT_VERSION,
} from "../prompts/extract-lease.prompt";
import {
  EXTRACT_RECEIPT_SYSTEM_PROMPT,
  PROMPT_VERSION as RECEIPT_PROMPT_VERSION,
} from "../prompts/extract-receipt.prompt";
import {
  EXTRACT_WARRANTY_SYSTEM_PROMPT,
  PROMPT_VERSION as WARRANTY_PROMPT_VERSION,
} from "../prompts/extract-warranty.prompt";
import { leaseExtractionSchema } from "../schemas/lease-extraction.schema";
import { receiptExtractionSchema } from "../schemas/receipt-extraction.schema";
import { warrantyExtractionSchema } from "../schemas/warranty-extraction.schema";

const MAX_EXTRACTION_CHARACTERS = 30000;

const logger = createLogger({ module: "extract-fields-chain" });

export type ExtractedFields = NormalizedExtraction & {
  promptVersion: string;
};

type ExtractionRunner = (documentText: string, subject: AiRunSubject) => Promise<ExtractedFields>;

type ExtractionConfig<TSchema extends z.ZodObject> = {
  schema: TSchema;
  systemPrompt: string;
  promptVersion: string;
  normalize: (raw: z.output<TSchema>) => NormalizedExtraction;
};

function defineExtraction<TSchema extends z.ZodObject>(
  config: ExtractionConfig<TSchema>,
): ExtractionRunner {
  return async (documentText, subject) => {
    const raw = await invokeStructured({
      tier: "reasoning",
      schema: config.schema,
      schemaName: "document_fields",
      messages: [
        new SystemMessage(config.systemPrompt),
        new HumanMessage(wrapUntrustedDocument(documentText, MAX_EXTRACTION_CHARACTERS)),
      ],
      kind: AiRunKind.EXTRACT,
      promptVersion: config.promptVersion,
      subject,
    });

    return { ...config.normalize(raw), promptVersion: config.promptVersion };
  };
}

const receiptExtraction = defineExtraction({
  schema: receiptExtractionSchema,
  systemPrompt: EXTRACT_RECEIPT_SYSTEM_PROMPT,
  promptVersion: RECEIPT_PROMPT_VERSION,
  normalize: normalizeReceipt,
});

const EXTRACTION_RUNNERS: Partial<Record<DocumentKind, ExtractionRunner>> = {
  [DocumentKind.RECEIPT]: receiptExtraction,
  [DocumentKind.INVOICE]: receiptExtraction,
  [DocumentKind.WARRANTY_CARD]: defineExtraction({
    schema: warrantyExtractionSchema,
    systemPrompt: EXTRACT_WARRANTY_SYSTEM_PROMPT,
    promptVersion: WARRANTY_PROMPT_VERSION,
    normalize: normalizeWarranty,
  }),
  [DocumentKind.LEASE]: defineExtraction({
    schema: leaseExtractionSchema,
    systemPrompt: EXTRACT_LEASE_SYSTEM_PROMPT,
    promptVersion: LEASE_PROMPT_VERSION,
    normalize: normalizeLease,
  }),
};

export function isExtractableKind(kind: DocumentKind): boolean {
  return kind in EXTRACTION_RUNNERS;
}

export async function extractFields(
  kind: DocumentKind,
  documentText: string,
  subject: AiRunSubject,
): Promise<ExtractedFields> {
  const runner = EXTRACTION_RUNNERS[kind];
  if (!runner) throw new ProviderError("No extraction is defined for this document kind.");

  try {
    return await runner(documentText, subject);
  } catch (error) {
    logger.error({ err: error, event: "ai.extraction_failed", kind }, "Field extraction failed");
    throw new ProviderError();
  }
}
