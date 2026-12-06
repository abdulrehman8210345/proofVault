import "server-only";

import { tool } from "@langchain/core/tools";
import { z } from "zod";

import { hybridSearch, type SearchHit } from "@/server/modules/search/search.service";

import { readToolSubject, readToolUserId } from "./tool-context";

const DEFAULT_RESULT_COUNT = 8;

export const searchDocumentsTool = tool(
  async ({ query, itemId, caseId }, config): Promise<SearchHit[]> =>
    hybridSearch({
      userId: readToolUserId(config),
      query,
      filters: { itemId, caseId },
      k: DEFAULT_RESULT_COUNT,
      subject: readToolSubject(config),
    }),
  {
    name: "search_documents",
    description:
      "Searches the user's own documents by meaning and by exact words. Optionally limited to one item or one case.",
    schema: z.object({
      query: z.string().describe("What to look for in the documents."),
      itemId: z.string().optional().describe("Only search documents linked to this item."),
      caseId: z.string().optional().describe("Only search documents linked to this case."),
    }),
  },
);
