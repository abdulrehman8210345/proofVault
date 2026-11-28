import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

import {
  buildChunkFilterClause,
  type ChunkSearchFilters,
  type ChunkSearchRow,
} from "./chunk-filters";
import { toVectorLiteral } from "./vector";

export type VectorSearchRow = ChunkSearchRow & { distance: number };

type VectorSearchParams = {
  userId: string;
  queryEmbedding: number[];
  filters?: ChunkSearchFilters;
  limit?: number;
};

const DEFAULT_LIMIT = 20;

export async function vectorSearch({
  userId,
  queryEmbedding,
  filters = {},
  limit = DEFAULT_LIMIT,
}: VectorSearchParams): Promise<VectorSearchRow[]> {
  const vector = toVectorLiteral(queryEmbedding);

  return prisma.$queryRaw<VectorSearchRow[]>(Prisma.sql`
    SELECT
      "id",
      "document_id" AS "documentId",
      "item_id" AS "itemId",
      "case_id" AS "caseId",
      "kind",
      "chunk_index" AS "chunkIndex",
      "page_number" AS "pageNumber",
      "content",
      "embedding" <=> ${vector}::vector AS "distance"
    FROM "chunks"
    WHERE "user_id" = ${userId}
    ${buildChunkFilterClause(filters)}
    ORDER BY "embedding" <=> ${vector}::vector
    LIMIT ${limit}
  `);
}
