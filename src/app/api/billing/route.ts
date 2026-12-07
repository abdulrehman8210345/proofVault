import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getBillingOverview } from "@/server/modules/billing/billing.service";

export const GET = route(async () => {
  const user = await requireUser();
  const overview = await getBillingOverview(user.id);

  return NextResponse.json(overview, { headers: { "Cache-Control": "private, no-store" } });
});
