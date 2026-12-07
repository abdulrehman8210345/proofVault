import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { cancelClaim } from "@/server/modules/claims/claims.service";

export const POST = route(
  async (_request: Request, context: RouteContext<"/api/claims/[claimId]/cancel">) => {
    const user = await requireUser();
    const { claimId } = await context.params;

    return NextResponse.json(await cancelClaim(user.id, claimId));
  },
);
