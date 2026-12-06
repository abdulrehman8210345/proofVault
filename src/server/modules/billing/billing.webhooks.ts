import "server-only";

import { EvidenceEventType, WebhookEventStatus } from "@/generated/prisma/enums";
import { withTransaction } from "@/server/db/transaction";
import { constructWebhookEvent, type Stripe } from "@/server/integrations/stripe";
import { createLogger } from "@/server/logger";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import { packCreditEntries, revocationEntries } from "./billing.credits";
import {
  appendLedgerEntries,
  finishWebhookEvent,
  findPurchaseByPaymentIntent,
  findPurchaseBySessionId,
  lockUserCredits,
  markPurchaseFailed,
  markPurchasePaid,
  markPurchaseRefunded,
  recordWebhookEvent,
} from "./billing.repository";

const logger = createLogger({ module: "billing-webhooks" });

type HandlerOutcome = "processed" | "ignored";

export type WebhookResult = { duplicate: boolean; outcome: HandlerOutcome | null };

function paymentIntentIdOf(value: string | { id: string } | null): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<HandlerOutcome> {
  if (session.payment_status !== "paid") return "ignored";

  const purchase = await findPurchaseBySessionId(session.id);
  if (!purchase) throw new Error(`No purchase exists for checkout session ${session.id}`);
  if (session.client_reference_id !== purchase.userId) {
    throw new Error(`Checkout session ${session.id} does not belong to the purchase owner`);
  }

  const granted = await withTransaction(async (tx) => {
    const paid = await markPurchasePaid(
      purchase.id,
      paymentIntentIdOf(session.payment_intent),
      tx,
    );
    if (!paid) return false;

    await lockUserCredits(tx, purchase.userId);
    await appendLedgerEntries(packCreditEntries(purchase.userId, purchase.id), tx);
    await appendEvent(
      {
        userId: purchase.userId,
        type: EvidenceEventType.PURCHASE_COMPLETED,
        subjectType: EVIDENCE_SUBJECT.PURCHASE,
        subjectId: purchase.id,
        payload: {
          purchaseId: purchase.id,
          productKey: purchase.productKey,
          amountMinor: purchase.amountMinor,
          currency: purchase.currency,
        },
      },
      tx,
    );

    return true;
  });

  return granted ? "processed" : "ignored";
}

async function handlePaymentFailed(session: Stripe.Checkout.Session): Promise<HandlerOutcome> {
  const purchase = await findPurchaseBySessionId(session.id);
  if (!purchase) return "ignored";

  return (await markPurchaseFailed(purchase.id)) ? "processed" : "ignored";
}

async function handleChargeRefunded(charge: Stripe.Charge): Promise<HandlerOutcome> {
  if (!charge.refunded) return "ignored";

  const paymentIntentId = paymentIntentIdOf(charge.payment_intent);
  const purchase = paymentIntentId ? await findPurchaseByPaymentIntent(paymentIntentId) : null;
  if (!purchase) return "ignored";

  const revoked = await withTransaction(async (tx) => {
    if (!(await markPurchaseRefunded(purchase.id, tx))) return false;

    await lockUserCredits(tx, purchase.userId);
    await appendLedgerEntries(await revocationEntries(purchase.userId, purchase.id, tx), tx);

    return true;
  });

  return revoked ? "processed" : "ignored";
}

async function dispatch(event: Stripe.Event): Promise<HandlerOutcome> {
  switch (event.type) {
    case "checkout.session.completed":
      return handleCheckoutCompleted(event.data.object);
    case "checkout.session.async_payment_failed":
      return handlePaymentFailed(event.data.object);
    case "charge.refunded":
      return handleChargeRefunded(event.data.object);
    default:
      return "ignored";
  }
}

export async function handleStripeEvent(rawBody: string, signature: string): Promise<WebhookResult> {
  const event = constructWebhookEvent(rawBody, signature);

  const { record, isNew } = await recordWebhookEvent(event.id, event.type);
  const alreadyDone =
    record.status === WebhookEventStatus.PROCESSED || record.status === WebhookEventStatus.IGNORED;
  if (!isNew && alreadyDone) return { duplicate: true, outcome: null };

  try {
    const outcome = await dispatch(event);
    await finishWebhookEvent(
      record.id,
      outcome === "processed" ? WebhookEventStatus.PROCESSED : WebhookEventStatus.IGNORED,
    );
    return { duplicate: false, outcome };
  } catch (error) {
    logger.error({ err: error, event: "billing.webhook_failed", stripeEventId: event.id }, "Webhook failed");
    await finishWebhookEvent(record.id, WebhookEventStatus.FAILED);
    throw error;
  }
}
