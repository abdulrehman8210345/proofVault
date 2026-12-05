import "server-only";

import { Document } from "@langchain/core/documents";
import { BaseRetriever } from "@langchain/core/retrievers";

import type { DocumentKind } from "@/generated/prisma/enums";
import type { ChunkSearchFilters } from "@/server/db/sql/chunk-filters";
import { hybridSearch, type SearchHit } from "@/server/modules/search/search.service";

import type { AiRunSubject } from "./ai-runs";

export type ChunkMetadata = {
  chunkId: string;
  documentId: string;
  itemId: string | null;
  caseId: string | null;
  kind: DocumentKind;
  pageNumber: number | null;
  chunkIndex: number;
  score: number;
  vectorDistance: number | null;
  matchedByKeyword: boolean;
};

type UserScopedRetrieverOptions = {
  userId: string;
  filters?: ChunkSearchFilters;
  k?: number;
  subject?: AiRunSubject;
};

function toDocument(hit: SearchHit): Document<ChunkMetadata> {
  return new Document({
    pageContent: hit.content,
    metadata: {
      chunkId: hit.id,
      documentId: hit.documentId,
      itemId: hit.itemId,
      caseId: hit.caseId,
      kind: hit.kind,
      pageNumber: hit.pageNumber,
      chunkIndex: hit.chunkIndex,
      score: hit.score,
      vectorDistance: hit.vectorDistance,
      matchedByKeyword: hit.matchedByKeyword,
    },
  });
}

export class UserScopedRetriever extends BaseRetriever<ChunkMetadata> {
  lc_namespace = ["proofvault", "retrievers"];

  private readonly options: UserScopedRetrieverOptions;

  constructor(options: UserScopedRetrieverOptions) {
    super();
    this.options = options;
  }

  async _getRelevantDocuments(query: string): Promise<Document<ChunkMetadata>[]> {
    const hits = await hybridSearch({ ...this.options, query });
    return hits.map(toDocument);
  }
}
