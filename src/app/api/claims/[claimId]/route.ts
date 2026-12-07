import { NextResponse } from "next/server";

import { editBodySchema } from "@/lib/validators/claim.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { getClaimDetail } from "@/server/modules/claims/claims.query.service";
import { editDraft } from "@/server/modules/claims/claims.service";

export const GET = route(async (_request: Request, context: RouteContext<"/api/claims/[claimId]">) => {
  const user = await requireUser();
  const { claimId } = await context.params;

  const claim = await getClaimDetail(user.id, claimId);
  return NextResponse.json(claim, { headers: { "Cache-Control": "private, no-store" } });
});

export const PATCH = route(async (request: Request, context: RouteContext<"/api/claims/[claimId]">) => {
  const user = await requireUser();
  const { claimId } = await context.params;
  const { body } = await parseJsonBody(request, editBodySchema);

  await editDraft(user.id, { claimId, body });
  return NextResponse.json({ queued: true }, { status: 202 });
});
