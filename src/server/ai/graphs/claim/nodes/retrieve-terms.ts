import "server-only";

import { ClaimType } from "@/generated/prisma/enums";
import { assignMarkers } from "@/server/ai/citations";
import type { ChunkSearchFilters } from "@/server/db/sql/chunk-filters";
import { hybridSearch, type SearchHit } from "@/server/modules/search/search.service";

import type {
  ClaimContext,
  RetrievedTerm,
  ClaimStateType,
  ClaimStateUpdate,
} from "../claim.state";
import { claimRunSubject } from "../run-subject";

const HITS_PER_QUERY = 5;
const MAX_RETRIEVED_TERMS = 8;
const MAX_TERM_CHARACTERS = 1500;
const MAX_ANSWER_QUERY_CHARACTERS = 300;

const TERM_QUERIES: Record<ClaimType, string[]> = {
  [ClaimType.WARRANTY]: [
    "warranty coverage terms and conditions",
    "warranty exclusions not covered",
    "how to make a warranty claim",
  ],
  [ClaimType.RETURN]: [
    "return policy refund and exchange conditions",
    "return window deadline and requirements",
  ],
  [ClaimType.DEPOSIT_DISPUTE]: [
    "security deposit return period and permitted deductions",
    "move-in condition inspection and existing damage",
    "tenant responsibilities for damage and cleaning",
  ],
};

export function buildTermQueries(
  claimType: ClaimType,
  issueSummary: string | null,
  clarificationAnswers: string[] = [],
): string[] {
  return [
    ...TERM_QUERIES[claimType],
    ...(issueSummary ? [issueSummary] : []),
    ...clarificationAnswers.map((answer) => answer.slice(0, MAX_ANSWER_QUERY_CHARACTERS)),
  ];
}

function scopeFilters({ item, case: claimCase }: ClaimContext): ChunkSearchFilters {
  if (item) return { itemId: item.id };
  if (claimCase) return { caseId: claimCase.id };
  return {};
}

function mergeBestHits(resultsPerQuery: SearchHit[][]): SearchHit[] {
  const bestById = new Map<string, SearchHit>();

  for (const hit of resultsPerQuery.flat()) {
    const current = bestById.get(hit.id);
    if (!current || hit.score > current.score) bestById.set(hit.id, hit);
  }

  return [...bestById.values()].sort((a, b) => b.score - a.score).slice(0, MAX_RETRIEVED_TERMS);
}

export async function retrieveTerms(state: ClaimStateType): Promise<ClaimStateUpdate> {
  if (!state.context) throw new Error("retrieve-terms ran before load-context");

  const { userId, context } = state;
  const filters = scopeFilters(context);
  const subject = claimRunSubject(state);

  const resultsPerQuery = await Promise.all(
    buildTermQueries(
      state.claimType,
      state.issueAnalysis?.summary ?? null,
      state.clarifications.map((clarification) => clarification.answer),
    ).map((query) =>
      hybridSearch({ userId, query, filters, k: HITS_PER_QUERY, subject }),
    ),
  );

  const retrievedTerms: RetrievedTerm[] = assignMarkers(mergeBestHits(resultsPerQuery)).map(
    ({ marker, hit }) => ({
      marker,
      chunkId: hit.id,
      documentId: hit.documentId,
      kind: hit.kind,
      pageNumber: hit.pageNumber,
      content: hit.content.slice(0, MAX_TERM_CHARACTERS),
    }),
  );

  return { retrievedTerms };
}
