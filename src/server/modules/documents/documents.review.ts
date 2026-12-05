import "server-only";

import type { Document } from "@/generated/prisma/client";
import { DocumentKind, DocumentStatus } from "@/generated/prisma/enums";
import { REVIEW_CONFIDENCE_THRESHOLD } from "@/lib/constants";
import { isExtractableKind } from "@/server/ai/chains/extract-fields.chain";
import {
  ITEM_SOURCE_KINDS,
  readReceiptExtraction,
} from "@/server/modules/items/items.extraction";

type ReviewableDocument = Pick<
  Document,
  "kind" | "extractedText" | "classificationConfidence" | "extraction"
>;

type FinalStatus = typeof DocumentStatus.READY | typeof DocumentStatus.NEEDS_REVIEW;

function readExtractionConfidence(extraction: ReviewableDocument["extraction"]): number | null {
  if (typeof extraction !== "object" || extraction === null || Array.isArray(extraction)) {
    return null;
  }

  return typeof extraction.confidence === "number" ? extraction.confidence : null;
}

function isMissingPurchaseDate(document: ReviewableDocument): boolean {
  if (!ITEM_SOURCE_KINDS.includes(document.kind)) return false;

  return readReceiptExtraction(document.extraction)?.fields.purchaseDate == null;
}

export function decideFinalStatus(document: ReviewableDocument): FinalStatus {
  if (document.kind === DocumentKind.PHOTO) return DocumentStatus.READY;
  if (!document.extractedText?.trim()) return DocumentStatus.NEEDS_REVIEW;

  const { classificationConfidence } = document;
  if (classificationConfidence !== null && classificationConfidence < REVIEW_CONFIDENCE_THRESHOLD) {
    return DocumentStatus.NEEDS_REVIEW;
  }

  if (isExtractableKind(document.kind)) {
    const extractionConfidence = readExtractionConfidence(document.extraction);
    if (extractionConfidence === null || extractionConfidence < REVIEW_CONFIDENCE_THRESHOLD) {
      return DocumentStatus.NEEDS_REVIEW;
    }
  }

  if (isMissingPurchaseDate(document)) return DocumentStatus.NEEDS_REVIEW;

  return DocumentStatus.READY;
}
