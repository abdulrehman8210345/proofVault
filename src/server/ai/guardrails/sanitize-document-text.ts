import "server-only";

export const PAGE_BREAK = "\f";

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000E-\u001F\u007F]/g;

export function sanitizeDocumentText(text: string, maxLength: number): string {
  return text.replace(CONTROL_CHARACTERS, "").replaceAll(PAGE_BREAK, "\n\n").slice(0, maxLength);
}

export function wrapUntrustedDocument(text: string, maxLength: number): string {
  return `<document>\n${sanitizeDocumentText(text, maxLength)}\n</document>`;
}
