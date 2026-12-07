import { z } from "zod";

import { DocumentKind, DocumentStatus } from "@/generated/prisma/enums";

export const DOCUMENTS_PAGE_SIZE = 20;

export const listDocumentsQuerySchema = z.object({
  status: z.enum(DocumentStatus).optional(),
  kind: z.enum(DocumentKind).optional(),
  itemId: z.string().min(1).optional(),
  caseId: z.string().min(1).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(DOCUMENTS_PAGE_SIZE),
  cursor: z.string().min(1).optional(),
});

export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;

export const patchDocumentBodySchema = z.object({
  kind: z.enum(DocumentKind).optional(),
  itemId: z.string().min(1).nullable().optional(),
});
