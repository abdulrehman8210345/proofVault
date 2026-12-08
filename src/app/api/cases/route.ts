import { NextResponse } from "next/server";

import { createCaseSchema } from "@/lib/validators/case.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { listCasesWithCounts } from "@/server/modules/cases/cases.query.service";
import { createCase } from "@/server/modules/cases/cases.service";

export const GET = route(async () => {
  const user = await requireUser();
  const result = await listCasesWithCounts(user.id);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const input = await parseJsonBody(request, createCaseSchema);

  const created = await createCase(user.id, input);
  return NextResponse.json({ id: created.id }, { status: 201 });
});
