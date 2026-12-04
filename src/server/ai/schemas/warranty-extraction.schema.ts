import { z } from "zod";

export const warrantyExtractionSchema = z.object({
  coverageSummary: z.string().optional().describe("One or two sentences on what is covered."),
  exclusions: z.array(z.string()).describe("Things the warranty does not cover. Empty if none."),
  startDateRule: z
    .string()
    .optional()
    .describe("When the warranty starts, in the document's words, e.g. from the purchase date."),
  durationMonths: z.number().optional().describe("Warranty length in months."),
  claimProcess: z.string().optional().describe("How to make a claim, in one or two sentences."),
  contactEmail: z.string().optional().describe("Email address for warranty claims."),
  requiresProofOfPurchase: z
    .boolean()
    .optional()
    .describe("True if a proof of purchase is required to claim. Leave out if not stated."),
  sourcePages: z.array(z.number()).describe("Page numbers where the warranty terms appear."),
  confidence: z.number().describe("How sure you are about these fields, from 0 to 1."),
});

export type WarrantyExtraction = z.infer<typeof warrantyExtractionSchema>;
