import "server-only";

import { extractText } from "unpdf";

import { ValidationError } from "@/server/errors";

import type { AiRunSubject } from "../ai-runs";
import { PAGE_BREAK } from "../guardrails/sanitize-document-text";
import { extractTextWithVision } from "./vision-ocr";

const MIN_PDF_TEXT_CHARACTERS = 40;

export type ExtractedContent = {
  text: string;
  pageCount: number | null;
};

async function extractPdfContent(
  bytes: Uint8Array,
  subject: AiRunSubject,
): Promise<ExtractedContent> {
  const { text: pages, totalPages } = await extractText(new Uint8Array(bytes));
  const embeddedText = pages.map((page) => page.trim()).join(PAGE_BREAK);

  if (embeddedText.replaceAll(PAGE_BREAK, "").length >= MIN_PDF_TEXT_CHARACTERS) {
    return { text: embeddedText, pageCount: totalPages };
  }

  const scannedText = await extractTextWithVision({
    bytes,
    mimeType: "application/pdf",
    subject,
    includeDescription: false,
  });

  return { text: scannedText, pageCount: totalPages };
}

export async function extractContent(
  bytes: Uint8Array,
  mimeType: string,
  subject: AiRunSubject,
): Promise<ExtractedContent> {
  switch (mimeType) {
    case "application/pdf":
      return extractPdfContent(bytes, subject);
    case "image/jpeg":
    case "image/png":
    case "image/webp":
      return {
        text: await extractTextWithVision({ bytes, mimeType, subject, includeDescription: true }),
        pageCount: null,
      };
    default:
      throw new ValidationError("This file type is not supported.");
  }
}
