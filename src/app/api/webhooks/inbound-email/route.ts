import { NextResponse } from "next/server";

import { route } from "@/server/http/route-handler";
import { verifyAndIngestWebhook } from "@/server/modules/inbound-email/inbound-email.service";

export const POST = route(async (request: Request) => {
  const result = await verifyAndIngestWebhook(request);
  return NextResponse.json({ received: true, outcome: result.outcome });
});
