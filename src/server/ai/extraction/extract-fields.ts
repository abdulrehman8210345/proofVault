import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind, type DocumentKind } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { invokeStructured } from "../invoke-structured";
import {
  buildExtractSystemPrompt,
  buildExtractUserPrompt,
  EXTRACT_PROMPT_VERSION,
} from "../prompts/extract.prompt";
import { EXTRACTION_DEFINITIONS } from "../schemas/extraction.schemas";
import type { AiRunSubject } from "../track-ai-run";

const MAX_EXTRACTION_CHARACTERS = 30000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const logger = createLogger({ module: "extract-fields" });

type FieldValue = string | number | null;

export type ExtractedFields = {
  promptVersion: string;
  fields: Record<string, FieldValue>;
};

export function isExtractableKind(kind: DocumentKind): boolean {
  return kind in EXTRACTION_DEFINITIONS;
}

function isRealIsoDate(value: unknown): boolean {
  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function clampConfidence(value: unknown): number {
  return typeof value === "number" ? Math.min(1, Math.max(0, value)) : 0;
}

export async function extractFields(
  kind: DocumentKind,
  documentText: string,
  subject: AiRunSubject,
): Promise<ExtractedFields> {
  const definition = EXTRACTION_DEFINITIONS[kind];
  if (!definition) throw new ProviderError("No extraction is defined for this document kind.");

  try {
    const fields = (await invokeStructured({
      tier: "chat",
      schema: definition.schema,
      schemaName: "document_fields",
      messages: [
        new SystemMessage(buildExtractSystemPrompt(definition.hint)),
        new HumanMessage(buildExtractUserPrompt(documentText.slice(0, MAX_EXTRACTION_CHARACTERS))),
      ],
      kind: AiRunKind.EXTRACT,
      promptVersion: EXTRACT_PROMPT_VERSION,
      subject,
    })) as Record<string, FieldValue>;

    for (const dateField of definition.dateFields) {
      if (fields[dateField] !== null && !isRealIsoDate(fields[dateField])) fields[dateField] = null;
    }
    fields.confidence = clampConfidence(fields.confidence);

    return { promptVersion: EXTRACT_PROMPT_VERSION, fields };
  } catch (error) {
    logger.error({ err: error, event: "ai.extraction_failed", kind }, "Field extraction failed");
    throw new ProviderError();
  }
}
