import "server-only";

import { randomUUID } from "node:crypto";

import { PurchaseStatus } from "@/generated/prisma/enums";
import { NotFoundError } from "@/server/errors";
import { createDisputePackCheckout } from "@/server/integrations/stripe";
import { findUserContact } from "@/server/modules/users/users.repository";

import { getEntitlements } from "./billing.entitlements";
import { createPurchase, DISPUTE_PACK_PRODUCT_KEY, listPurchases } from "./billing.repository";

const PURCHASE_HISTORY_LIMIT = 20;

export async function createCheckoutSession(userId: string): Promise<{ url: string }> {
  const user = await findUserContact(userId);
  if (!user) throw new NotFoundError();

  const purchaseId = randomUUID();
  const session = await createDisputePackCheckout({
    userId,
    purchaseId,
    customerEmail: user.email,
  });

  await createPurchase({
    id: purchaseId,
    userId,
    productKey: DISPUTE_PACK_PRODUCT_KEY,
    stripeCheckoutSessionId: session.id,
    amountMinor: session.amountTotal,
    currency: session.currency,
    status: PurchaseStatus.PENDING,
  });

  return { url: session.url };
}

export async function getBillingOverview(userId: string) {
  const [entitlements, purchases] = await Promise.all([
    getEntitlements(userId),
    listPurchases(userId, PURCHASE_HISTORY_LIMIT),
  ]);

  return { entitlements, purchases };
}
