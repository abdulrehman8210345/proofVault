import { NextResponse } from "next/server";

import { ValidationError } from "@/server/errors";
import { route } from "@/server/http/route-handler";
import { handleStripeEvent } from "@/server/modules/billing/billing.webhooks";

export const POST = route(async (request: Request) => {
  const signature = request.headers.get("stripe-signature");
  if (!signature) throw new ValidationError("The webhook signature is missing.");

  const rawBody = await request.text();
  await handleStripeEvent(rawBody, signature);

  return NextResponse.json({ received: true });
});
