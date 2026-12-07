import { NextResponse, type NextRequest } from "next/server";

import { aiUsageQuerySchema } from "@/lib/validators/ai-usage.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getAiUsageSummary } from "@/server/modules/ai-runs/ai-usage.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const { days } = aiUsageQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  const summary = await getAiUsageSummary(user.id, days);
  return NextResponse.json(summary, { headers: { "Cache-Control": "private, no-store" } });
});
