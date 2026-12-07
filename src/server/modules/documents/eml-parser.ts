import "server-only";

import { fileTypeFromBuffer } from "file-type";
import { simpleParser } from "mailparser";

import { MAX_FILES_PER_BATCH, MAX_UPLOAD_BYTES } from "@/lib/constants";

const ATTACHMENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type EmlAttachment = {
  filename: string;
  mimeType: string;
  content: Buffer;
};

export type ParsedEml = {
  text: string;
  attachments: EmlAttachment[];
};

async function toAllowedAttachment(
  filename: string | undefined,
  content: Buffer,
): Promise<EmlAttachment | null> {
  if (content.length === 0 || content.length > MAX_UPLOAD_BYTES) return null;

  const detected = await fileTypeFromBuffer(content);
  if (!detected || !ATTACHMENT_MIME_TYPES.has(detected.mime)) return null;

  return {
    filename: filename ?? `attachment.${detected.ext}`,
    mimeType: detected.mime,
    content,
  };
}

export async function parseEml(bytes: Uint8Array): Promise<ParsedEml> {
  const email = await simpleParser(Buffer.from(bytes));

  const header = [
    email.from?.text && `From: ${email.from.text}`,
    email.date && `Date: ${email.date.toISOString()}`,
    email.subject && `Subject: ${email.subject}`,
  ].filter(Boolean);

  const candidates = await Promise.all(
    email.attachments.map((attachment) =>
      toAllowedAttachment(attachment.filename, attachment.content),
    ),
  );

  return {
    text: [...header, "", email.text ?? ""].join("\n").trim(),
    attachments: candidates
      .filter((attachment): attachment is EmlAttachment => attachment !== null)
      .slice(0, MAX_FILES_PER_BATCH),
  };
}

export type EmlSummary = {
  from: string;
  subject: string;
  attachmentCount: number;
};

const MAX_SUMMARY_FIELD_LENGTH = 300;

export async function readEmlSummary(bytes: Uint8Array): Promise<EmlSummary> {
  const email = await simpleParser(Buffer.from(bytes));

  return {
    from: (email.from?.text ?? "").slice(0, MAX_SUMMARY_FIELD_LENGTH),
    subject: (email.subject ?? "").slice(0, MAX_SUMMARY_FIELD_LENGTH),
    attachmentCount: email.attachments.length,
  };
}
