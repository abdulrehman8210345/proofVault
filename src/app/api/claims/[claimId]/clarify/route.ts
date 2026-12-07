import { NextResponse } from "next/server";

import { clarifyBodySchema } from "@/lib/validators/claim.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { submitClarification } from "@/server/modules/claims/claims.service";

export const POST = route(
  async (request: Request, context: RouteContext<"/api/claims/[claimId]/clarify">) => {
    const user = await requireUser();
    const { claimId } = await context.params;
    const { answer } = await parseJsonBody(request, clarifyBodySchema);

    await submitClarification(user.id, { claimId, answer });
    return NextResponse.json({ queued: true }, { status: 202 });
  },
);
