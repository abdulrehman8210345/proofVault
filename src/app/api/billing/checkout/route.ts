import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { createCheckoutSession } from "@/server/modules/billing/billing.service";
import { enforceRateLimit } from "@/server/security/rate-limit";

export const POST = route(async () => {
  const user = await requireUser();
  await enforceRateLimit(user.id, "MUTATION");

  const session = await createCheckoutSession(user.id);
  return NextResponse.json(session);
});
