import "server-only";

import { simpleParser } from "mailparser";
import { extractText } from "unpdf";

import { ValidationError } from "@/server/errors";

import type { AiRunSubject } from "../track-ai-run";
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
  const { text, totalPages } = await extractText(new Uint8Array(bytes), { mergePages: true });
  const embeddedText = text.trim();

  if (embeddedText.length >= MIN_PDF_TEXT_CHARACTERS) {
    return { text: embeddedText, pageCount: totalPages };
  }

  const scannedText = await extractTextWithVision(bytes, "application/pdf", subject);
  return { text: scannedText, pageCount: totalPages };
}

async function extractEmailContent(bytes: Uint8Array): Promise<ExtractedContent> {
  const email = await simpleParser(Buffer.from(bytes));

  const header = [
    email.from?.text && `From: ${email.from.text}`,
    email.to && !Array.isArray(email.to) && `To: ${email.to.text}`,
    email.date && `Date: ${email.date.toISOString()}`,
    email.subject && `Subject: ${email.subject}`,
  ].filter(Boolean);

  return { text: [...header, "", email.text ?? ""].join("\n").trim(), pageCount: null };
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
      return { text: await extractTextWithVision(bytes, mimeType, subject), pageCount: null };
    case "message/rfc822":
      return extractEmailContent(bytes);
    default:
      throw new ValidationError("This file type is not supported.");
  }
}
