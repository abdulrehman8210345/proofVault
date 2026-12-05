import { DocumentKind } from "@/generated/prisma/enums";

export const KIND_LABELS: Record<DocumentKind, string> = {
  [DocumentKind.RECEIPT]: "Receipt",
  [DocumentKind.INVOICE]: "Invoice",
  [DocumentKind.WARRANTY_CARD]: "Warranty card",
  [DocumentKind.MANUAL]: "Manual",
  [DocumentKind.LEASE]: "Lease agreement",
  [DocumentKind.LETTER_PDF]: "Letter",
  [DocumentKind.EMAIL]: "Email",
  [DocumentKind.PHOTO]: "Photo",
  [DocumentKind.OTHER]: "Document",
};

type HeaderSource = {
  kind: DocumentKind;
  filename: string;
  extraction: unknown;
};

function readExtractedField(extraction: unknown, field: string): string | null {
  if (typeof extraction !== "object" || extraction === null) return null;

  const fields = (extraction as { fields?: unknown }).fields;
  if (typeof fields !== "object" || fields === null) return null;

  const value = (fields as Record<string, unknown>)[field];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function describeSource({ filename, extraction }: HeaderSource): string {
  const merchant = readExtractedField(extraction, "merchant");
  if (merchant) {
    const purchaseDate = readExtractedField(extraction, "purchaseDate");
    return purchaseDate ? `from ${merchant}, ${purchaseDate}` : `from ${merchant}`;
  }

  const propertyAddress = readExtractedField(extraction, "propertyAddress");
  if (propertyAddress) return `for ${propertyAddress}`;

  return `(${filename})`;
}

export function buildChunkHeader(source: HeaderSource): string {
  return `${KIND_LABELS[source.kind]} ${describeSource(source)}:`;
}
