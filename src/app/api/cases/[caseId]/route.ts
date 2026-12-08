import { NextResponse } from "next/server";

import { updateCaseSchema } from "@/lib/validators/case.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getCaseDetail } from "@/server/modules/cases/cases.query.service";
import { updateCase } from "@/server/modules/cases/cases.service";

export const GET = route(async (_request: Request, context: RouteContext<"/api/cases/[caseId]">) => {
  const user = await requireUser();
  const { caseId } = await context.params;

  const detail = await getCaseDetail(user.id, caseId);
  return NextResponse.json(detail, { headers: { "Cache-Control": "private, no-store" } });
});

export const PATCH = route(async (request: Request, context: RouteContext<"/api/cases/[caseId]">) => {
  const user = await requireUser();
  const { caseId } = await context.params;
  const body = await request.json();

  await updateCase(user.id, updateCaseSchema.parse({ ...body, caseId }));
  return NextResponse.json({ updated: true });
});
