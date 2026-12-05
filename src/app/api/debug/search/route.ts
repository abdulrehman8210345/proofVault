import { NextResponse, type NextRequest } from "next/server";

import { debugSearchSchema } from "@/lib/validators/search.schema";
import { requireUser } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { route } from "@/server/http/route-handler";
import { hybridSearch } from "@/server/modules/search/search.service";

const PREVIEW_CHARACTERS = 200;

export const GET = route(async (request: NextRequest) => {
  if (process.env.NODE_ENV === "production") throw new NotFoundError();

  const user = await requireUser();
  const { q, itemId, caseId, kind, k } = debugSearchSchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  const hits = await hybridSearch({ userId: user.id, query: q, filters: { itemId, caseId, kind }, k });

  return NextResponse.json({
    query: q,
    results: hits.map((hit) => ({
      documentId: hit.documentId,
      itemId: hit.itemId,
      kind: hit.kind,
      pageNumber: hit.pageNumber,
      score: hit.score,
      vectorDistance: hit.vectorDistance,
      matchedByKeyword: hit.matchedByKeyword,
      preview: hit.content.slice(0, PREVIEW_CHARACTERS),
    })),
  });
});
