import { NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { requestComparison } from "@/server/modules/cases/comparisons.service";

const bodySchema = z.object({ roomIds: z.array(z.string().min(1)).min(1).max(30) });

export const POST = route(async (request: Request, context: RouteContext<"/api/cases/[caseId]/compare">) => {
  const user = await requireUser();
  const { caseId } = await context.params;
  const { roomIds } = await parseJsonBody(request, bodySchema);

  const result = await requestComparison(user.id, { caseId, roomIds });
  return NextResponse.json(result, { status: 202 });
});
