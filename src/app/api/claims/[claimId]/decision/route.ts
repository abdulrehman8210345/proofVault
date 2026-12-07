import { NextResponse } from "next/server";

import { decisionBodySchema } from "@/lib/validators/claim.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { decideClaim } from "@/server/modules/claims/claims.service";

export const POST = route(
  async (request: Request, context: RouteContext<"/api/claims/[claimId]/decision">) => {
    const user = await requireUser();
    const { claimId } = await context.params;
    const { decision, recipientEmail } = await parseJsonBody(request, decisionBodySchema);

    const result = await decideClaim(user.id, { claimId, decision, recipientEmail });
    return NextResponse.json(result, { status: 202 });
  },
);
