import "server-only";

const MAX_FILENAME_LENGTH = 100;
const FALLBACK_FILENAME = "file";

export function sanitizeFilename(filename: string): string {
  const baseName = filename.split(/[\\/]/).pop() ?? "";

  const cleaned = baseName
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^[._]+/, "")
    .slice(-MAX_FILENAME_LENGTH);

  return cleaned || FALLBACK_FILENAME;
}

type BuildStorageKeyParams = {
  userId: string;
  documentId: string;
  filename: string;
  date?: Date;
};

export function buildStorageKey({
  userId,
  documentId,
  filename,
  date = new Date(),
}: BuildStorageKeyParams): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `u/${userId}/${year}/${month}/${documentId}/${sanitizeFilename(filename)}`;
}
