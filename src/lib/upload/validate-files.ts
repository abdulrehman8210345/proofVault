import { ALLOWED_MIME_TYPES, MAX_FILES_PER_BATCH, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";

const ALLOWED = new Set<string>(ALLOWED_MIME_TYPES);

export const ACCEPT_ATTRIBUTE = [...ALLOWED_MIME_TYPES, ".eml"].join(",");

function effectiveMimeType(file: File): string {
  if (file.type) return file.type;
  return file.name.toLowerCase().endsWith(".eml") ? "message/rfc822" : "";
}

export type FileCheck = { accepted: File[]; rejected: Array<{ name: string; reason: string }> };

export function checkFiles(files: File[], alreadyQueued = 0): FileCheck {
  const accepted: File[] = [];
  const rejected: FileCheck["rejected"] = [];

  for (const file of files) {
    if (!ALLOWED.has(effectiveMimeType(file))) {
      rejected.push({ name: file.name, reason: "Use a PDF, JPG, PNG, WebP or .eml file." });
    } else if (file.size === 0) {
      rejected.push({ name: file.name, reason: "This file is empty." });
    } else if (file.size > MAX_UPLOAD_BYTES) {
      rejected.push({ name: file.name, reason: `Larger than ${formatBytes(MAX_UPLOAD_BYTES)}.` });
    } else if (accepted.length + alreadyQueued >= MAX_FILES_PER_BATCH * 3) {
      rejected.push({ name: file.name, reason: "Too many files at once. Add the rest after these finish." });
    } else {
      accepted.push(file);
    }
  }

  return { accepted, rejected };
}

export function mimeTypeOf(file: File): string {
  return effectiveMimeType(file);
}
