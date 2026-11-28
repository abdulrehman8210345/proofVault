import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

import {
  buildChunkFilterClause,
  type ChunkSearchFilters,
  type ChunkSearchRow,
} from "./chunk-filters";

export type KeywordSearchRow = ChunkSearchRow & { rank: number };

type KeywordSearchParams = {
  userId: string;
  query: string;
  filters?: ChunkSearchFilters;
  limit?: number;
};

const DEFAULT_LIMIT = 20;

export async function keywordSearch({
  userId,
  query,
  filters = {},
  limit = DEFAULT_LIMIT,
}: KeywordSearchParams): Promise<KeywordSearchRow[]> {
  return prisma.$queryRaw<KeywordSearchRow[]>(Prisma.sql`
    SELECT
      "id",
      "document_id" AS "documentId",
      "item_id" AS "itemId",
      "case_id" AS "caseId",
      "kind",
      "chunk_index" AS "chunkIndex",
      "page_number" AS "pageNumber",
      "content",
      ts_rank_cd("content_tsv", "tsquery") AS "rank"
    FROM "chunks", websearch_to_tsquery('english', ${query}::text) AS "tsquery"
    WHERE "user_id" = ${userId}
      AND "content_tsv" @@ "tsquery"
    ${buildChunkFilterClause(filters)}
    ORDER BY "rank" DESC
    LIMIT ${limit}
  `);
}
