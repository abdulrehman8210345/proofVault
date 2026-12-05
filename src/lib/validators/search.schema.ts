import { z } from "zod";

import { DocumentKind } from "@/generated/prisma/enums";

export const debugSearchSchema = z.object({
  q: z.string().trim().min(1).max(500),
  itemId: z.string().min(1).optional(),
  caseId: z.string().min(1).optional(),
  kind: z.enum(DocumentKind).optional(),
  k: z.coerce.number().int().min(1).max(20).default(8),
});

export type DebugSearchInput = z.infer<typeof debugSearchSchema>;
