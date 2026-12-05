import "server-only";

import type { AiRunSubject } from "@/server/ai/ai-runs";
import { embedSearchQuery } from "@/server/ai/embeddings";
import type { ChunkSearchFilters, ChunkSearchRow } from "@/server/db/sql/chunk-filters";
import { keywordSearch } from "@/server/db/sql/keyword-search";
import { vectorSearch } from "@/server/db/sql/vector-search";

import { reciprocalRankFusion } from "./rank-fusion";

const CANDIDATES_PER_SEARCH = 20;
const DEFAULT_RESULT_COUNT = 8;
const MAX_QUERY_CHARACTERS = 500;

export type SearchHit = ChunkSearchRow & {
  score: number;
  vectorDistance: number | null;
  matchedByKeyword: boolean;
};

export type HybridSearchParams = {
  userId: string;
  query: string;
  filters?: ChunkSearchFilters;
  k?: number;
  subject?: AiRunSubject;
};

export async function hybridSearch({
  userId,
  query,
  filters = {},
  k = DEFAULT_RESULT_COUNT,
  subject = { userId, subjectType: "search", subjectId: "hybrid-search" },
}: HybridSearchParams): Promise<SearchHit[]> {
  const trimmedQuery = query.trim().slice(0, MAX_QUERY_CHARACTERS);
  if (!trimmedQuery) return [];

  const [queryEmbedding, keywordRows] = await Promise.all([
    embedSearchQuery(trimmedQuery, subject),
    keywordSearch({ userId, query: trimmedQuery, filters, limit: CANDIDATES_PER_SEARCH }),
  ]);
  const vectorRows = await vectorSearch({
    userId,
    queryEmbedding,
    filters,
    limit: CANDIDATES_PER_SEARCH,
  });

  const rowsById = new Map<string, ChunkSearchRow>();
  for (const row of [...vectorRows, ...keywordRows]) rowsById.set(row.id, row);

  const distanceById = new Map(vectorRows.map((row) => [row.id, row.distance]));
  const keywordIds = new Set(keywordRows.map((row) => row.id));

  const fused = reciprocalRankFusion(
    [vectorRows.map((row) => row.id), keywordRows.map((row) => row.id)],
    k,
  );

  return fused.flatMap(({ id, score }) => {
    const row = rowsById.get(id);
    if (!row) return [];

    return [
      {
        ...row,
        score,
        vectorDistance: distanceById.get(id) ?? null,
        matchedByKeyword: keywordIds.has(id),
      },
    ];
  });
}
