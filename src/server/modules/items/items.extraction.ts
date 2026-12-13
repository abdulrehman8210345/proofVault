import { z } from "zod";

import { DocumentKind } from "@/generated/prisma/enums";

export const ITEM_SOURCE_KINDS: readonly DocumentKind[] = [
  DocumentKind.RECEIPT,
  DocumentKind.INVOICE,
];

const storedReceiptExtractionSchema = z.object({
  confidence: z.number(),
  fields: z.object({
    merchant: z.string().nullable(),
    purchaseDate: z.string().nullable(),
    currency: z.string().nullable(),
    totalAmountMinor: z.number().nullable(),
    lineItems: z.array(
      z.object({
        name: z.string(),
        brand: z.string().nullable(),
        model: z.string().nullable(),
        serialNumber: z.string().nullable(),
        warrantyMonths: z.number().nullable().optional(),
        unitPriceMinor: z.number().nullable(),
      }),
    ),
    returnWindowDays: z.number().nullable(),
    warrantyMonths: z.number().nullable(),
    fieldConfidence: z.record(z.string(), z.number()).nullable().optional(),
  }),
});

export type StoredReceiptExtraction = z.infer<
  typeof storedReceiptExtractionSchema
>;

export type ItemDraft = {
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  priceMinor: number | null;
  warrantyMonths: number | null;
};

export function readReceiptExtraction(
  extraction: unknown,
): StoredReceiptExtraction | null {
  const parsed = storedReceiptExtractionSchema.safeParse(extraction);
  return parsed.success ? parsed.data : null;
}

const NON_PRODUCT_LINE =
  /^(standard |express |free |home )?(delivery|shipping|postage|freight|handling|packaging|service charge|sales tax|tax|vat|gst|tip|gratuity|discount|coupon|surcharge)\b/i;

export function buildItemDrafts(
  fields: StoredReceiptExtraction["fields"],
): ItemDraft[] {
  const { merchant, totalAmountMinor } = fields;
  const productLines = fields.lineItems.filter(
    (line) => !NON_PRODUCT_LINE.test(line.name.trim()),
  );
  const lineItems = productLines.length > 0 ? productLines : fields.lineItems;

  if (lineItems.length === 0) {
    return merchant
      ? [
          {
            name: `Purchase from ${merchant}`,
            brand: null,
            model: null,
            serialNumber: null,
            priceMinor: totalAmountMinor,
            warrantyMonths: fields.warrantyMonths,
          },
        ]
      : [];
  }

  const soleItemPrice = lineItems.length === 1 ? totalAmountMinor : null;
  const lineWarranties = lineItems.some((line) => line.warrantyMonths != null);

  return lineItems.map((lineItem) => ({
    name: lineItem.name,
    brand: lineItem.brand,
    model: lineItem.model,
    serialNumber: lineItem.serialNumber,
    priceMinor: lineItem.unitPriceMinor ?? soleItemPrice,
    warrantyMonths:
      lineItem.warrantyMonths ?? (lineWarranties ? null : fields.warrantyMonths),
  }));
}
