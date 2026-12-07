import { NextResponse, type NextRequest } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { listDocuments } from "@/server/modules/documents/documents.query.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const result = await listDocuments(user.id, Object.fromEntries(request.nextUrl.searchParams));
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});
