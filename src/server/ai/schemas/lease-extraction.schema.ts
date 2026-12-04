import { z } from "zod";

export const leaseExtractionSchema = z.object({
  propertyAddress: z.string().optional().describe("Address of the rented property."),
  leaseStart: z.string().optional().describe("Lease start date in YYYY-MM-DD format."),
  leaseEnd: z.string().optional().describe("Lease end date in YYYY-MM-DD format."),
  depositAmount: z
    .string()
    .optional()
    .describe("Security deposit exactly as printed, digits and separators only."),
  depositReturnDays: z
    .number()
    .optional()
    .describe("Days the landlord has to return the deposit after move-out."),
  permittedDeductions: z
    .array(z.string())
    .describe("Reasons the landlord may deduct from the deposit. Empty if none are listed."),
  confidence: z.number().describe("How sure you are about these fields, from 0 to 1."),
});

export type LeaseExtraction = z.infer<typeof leaseExtractionSchema>;
