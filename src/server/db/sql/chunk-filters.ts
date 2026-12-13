import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { DocumentKind } from "@/generated/prisma/enums";

export type ChunkSearchFilters = {
  itemId?: string;
  caseId?: string;
  kind?: DocumentKind;
};

export type ChunkSearchRow = {
  id: string;
  documentId: string;
  itemId: string | null;
  caseId: string | null;
  kind: DocumentKind;
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
};

export function buildChunkFilterClause({ itemId, caseId, kind }: ChunkSearchFilters): Prisma.Sql {
  const conditions: Prisma.Sql[] = [];

  if (itemId) {
    conditions.push(
      Prisma.sql`AND ("item_id" = ${itemId} OR "document_id" IN (SELECT "primary_document_id" FROM "items" WHERE "id" = ${itemId}))`,
    );
  }
  if (caseId) conditions.push(Prisma.sql`AND "case_id" = ${caseId}`);
  if (kind) conditions.push(Prisma.sql`AND "kind" = ${kind}::"DocumentKind"`);

  return conditions.length > 0 ? Prisma.join(conditions, " ") : Prisma.empty;
}
