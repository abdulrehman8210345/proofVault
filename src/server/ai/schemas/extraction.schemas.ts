import { z } from "zod";

import { DocumentKind } from "@/generated/prisma/enums";

const isoDate = z.string().nullable();

const confidence = z
  .number()
  .describe("How sure you are that the extracted fields are correct, from 0 to 1.");

export const receiptFieldsSchema = z.object({
  merchant: z.string().nullable().describe("Name of the store or seller."),
  productName: z.string().nullable().describe("Main product purchased. Null if several unrelated items."),
  purchaseDate: isoDate.describe("Date of purchase in YYYY-MM-DD format."),
  totalAmount: z.number().nullable().describe("Total paid as a plain number, e.g. 1999.99."),
  currency: z.string().nullable().describe("ISO 4217 currency code such as USD, EUR or PKR."),
  orderNumber: z.string().nullable().describe("Order, receipt or invoice number."),
  serialNumber: z.string().nullable().describe("Product serial number if printed."),
  returnWindowDays: z.number().nullable().describe("Number of days the store allows returns."),
  warrantyMonths: z.number().nullable().describe("Warranty length in months if the receipt states it."),
  confidence,
});

export const warrantyFieldsSchema = z.object({
  productName: z.string().nullable().describe("Product covered by the warranty."),
  provider: z.string().nullable().describe("Company providing the warranty."),
  warrantyStartDate: isoDate.describe("Date the warranty starts in YYYY-MM-DD format."),
  warrantyEndDate: isoDate.describe("Date the warranty ends in YYYY-MM-DD format, only if stated."),
  warrantyMonths: z.number().nullable().describe("Warranty length in months."),
  serialNumber: z.string().nullable().describe("Product serial number if printed."),
  coverageSummary: z.string().nullable().describe("One or two sentences on what is covered."),
  confidence,
});

export const leaseFieldsSchema = z.object({
  landlordName: z.string().nullable().describe("Name of the landlord or property manager."),
  propertyAddress: z.string().nullable().describe("Address of the rented property."),
  leaseStartDate: isoDate.describe("Lease start date in YYYY-MM-DD format."),
  leaseEndDate: isoDate.describe("Lease end date in YYYY-MM-DD format."),
  monthlyRent: z.number().nullable().describe("Monthly rent as a plain number."),
  securityDeposit: z.number().nullable().describe("Security deposit as a plain number."),
  currency: z.string().nullable().describe("ISO 4217 currency code such as USD, EUR or PKR."),
  noticePeriodDays: z.number().nullable().describe("Days of notice required to end the lease."),
  depositReturnDays: z.number().nullable().describe("Days the landlord has to return the deposit."),
  confidence,
});

export type ExtractionDefinition = {
  schema: z.ZodObject;
  dateFields: readonly string[];
  hint: string;
};

const RECEIPT_DEFINITION: ExtractionDefinition = {
  schema: receiptFieldsSchema,
  dateFields: ["purchaseDate"],
  hint: "The document is a receipt or invoice for a purchase.",
};

export const EXTRACTION_DEFINITIONS: Partial<Record<DocumentKind, ExtractionDefinition>> = {
  [DocumentKind.RECEIPT]: RECEIPT_DEFINITION,
  [DocumentKind.INVOICE]: RECEIPT_DEFINITION,
  [DocumentKind.WARRANTY_CARD]: {
    schema: warrantyFieldsSchema,
    dateFields: ["warrantyStartDate", "warrantyEndDate"],
    hint: "The document is a warranty card or guarantee certificate.",
  },
  [DocumentKind.LEASE]: {
    schema: leaseFieldsSchema,
    dateFields: ["leaseStartDate", "leaseEndDate"],
    hint: "The document is a rental or tenancy agreement.",
  },
};
