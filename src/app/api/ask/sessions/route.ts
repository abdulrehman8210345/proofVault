import { NextResponse, type NextRequest } from "next/server";

import { listSessionsQuerySchema } from "@/lib/validators/ask.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { listSessions } from "@/server/modules/ask/ask.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const { limit, cursor } = listSessionsQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  const result = await listSessions(user.id, limit, cursor);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});
