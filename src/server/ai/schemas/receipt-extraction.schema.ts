import { z } from "zod";

const lineItemSchema = z.object({
  name: z.string().describe("Product or service name as printed."),
  brand: z.string().optional().describe("Brand or manufacturer if printed."),
  model: z.string().optional().describe("Model name or number if printed."),
  serialNumber: z.string().optional().describe("Serial number if printed."),
  quantity: z.number().optional().describe("Quantity purchased."),
  unitPrice: z
    .string()
    .optional()
    .describe("Price of one unit exactly as printed, digits and separators only."),
  warrantyMonths: z
    .number()
    .optional()
    .describe("Warranty length in months for this item only, when the receipt names this product. Leave out otherwise."),
});

export const receiptExtractionSchema = z.object({
  merchant: z.string().optional().describe("Name of the store or seller."),
  purchaseDate: z.string().optional().describe("Date of purchase in YYYY-MM-DD format."),
  currency: z.string().optional().describe("ISO 4217 currency code such as USD, EUR or PKR."),
  totalAmount: z
    .string()
    .optional()
    .describe("Total paid exactly as printed, digits and separators only, e.g. 1,999.00."),
  lineItems: z.array(lineItemSchema).describe("Every purchased item. Empty if none are listed."),
  returnWindowDays: z.number().optional().describe("Days the store allows returns, if stated."),
  warrantyMonths: z.number().optional().describe("Warranty length in months, only when the receipt states one warranty for the whole purchase or there is a single item. Leave out when it names one product."),
  fieldConfidence: z
    .object({
      merchant: z.number().describe("Confidence from 0 to 1 in the merchant."),
      purchaseDate: z.number().describe("Confidence from 0 to 1 in the purchase date."),
      totalAmount: z.number().describe("Confidence from 0 to 1 in the total amount."),
      warrantyMonths: z.number().describe("Confidence from 0 to 1 in the warranty length."),
    })
    .describe("How sure you are about each key field."),
});

export type ReceiptExtraction = z.infer<typeof receiptExtractionSchema>;
