import { NextResponse } from "next/server";

import { decideFindingSchema } from "@/lib/validators/case.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { decideFinding } from "@/server/modules/cases/comparisons.service";

const bodySchema = decideFindingSchema.omit({ findingId: true });

export const PATCH = route(async (request: Request, context: RouteContext<"/api/findings/[findingId]">) => {
  const user = await requireUser();
  const { findingId } = await context.params;
  const { decision, note } = await parseJsonBody(request, bodySchema);

  await decideFinding(user.id, { findingId, decision, note });
  return NextResponse.json({ decided: true });
});
