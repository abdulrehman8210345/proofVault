import "server-only";

import Stripe from "stripe";

import { env } from "@/env";
import { CHECKOUT_SESSION_MINUTES } from "@/lib/constants";
import { ProviderError, ValidationError } from "@/server/errors";

let client: Stripe | null = null;

function getClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) throw new ProviderError("Payments are not set up yet.");

  client ??= new Stripe(env.STRIPE_SECRET_KEY);
  return client;
}

export type CheckoutSessionSummary = {
  id: string;
  url: string;
  amountTotal: number;
  currency: string;
};

type CreateCheckoutParams = {
  userId: string;
  purchaseId: string;
  customerEmail: string;
};

export async function createDisputePackCheckout({
  userId,
  purchaseId,
  customerEmail,
}: CreateCheckoutParams): Promise<CheckoutSessionSummary> {
  if (!env.STRIPE_PRICE_DISPUTE_PACK) throw new ProviderError("Payments are not set up yet.");

  const session = await getClient().checkout.sessions.create(
    {
      mode: "payment",
      line_items: [{ price: env.STRIPE_PRICE_DISPUTE_PACK, quantity: 1 }],
      client_reference_id: userId,
      customer_email: customerEmail,
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_SESSION_MINUTES * 60,
      metadata: { purchaseId },
      success_url: `${env.APP_URL}/billing?checkout=success`,
      cancel_url: `${env.APP_URL}/billing?checkout=cancelled`,
    },
    { idempotencyKey: `checkout-${purchaseId}` },
  );

  if (!session.url) throw new ProviderError();

  return {
    id: session.id,
    url: session.url,
    amountTotal: session.amount_total ?? 0,
    currency: (session.currency ?? "usd").toUpperCase(),
  };
}

export function constructWebhookEvent(rawBody: string, signature: string): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new ProviderError("Payments are not set up yet.");

  try {
    return getClient().webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw new ValidationError("The webhook signature is not valid.");
  }
}

export type { Stripe };
