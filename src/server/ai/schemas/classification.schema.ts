import { z } from "zod";

import { DocumentKind } from "@/generated/prisma/enums";

export const classificationSchema = z.object({
  kind: z
    .enum([
      DocumentKind.RECEIPT,
      DocumentKind.INVOICE,
      DocumentKind.WARRANTY_CARD,
      DocumentKind.MANUAL,
      DocumentKind.LEASE,
      DocumentKind.LETTER_PDF,
      DocumentKind.OTHER,
    ])
    .describe("The kind of document."),
  confidence: z.number().describe("How sure you are, from 0 (guessing) to 1 (certain)."),
  reasoning: z.string().describe("One short sentence explaining why you chose this kind."),
});

export type Classification = z.infer<typeof classificationSchema>;
