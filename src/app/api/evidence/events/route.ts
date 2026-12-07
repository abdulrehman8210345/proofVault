import { NextResponse, type NextRequest } from "next/server";

import { listTimelineQuerySchema } from "@/lib/validators/user.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { listTimeline } from "@/server/modules/evidence/evidence.timeline.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const query = listTimelineQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

  const result = await listTimeline(user.id, query);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});
