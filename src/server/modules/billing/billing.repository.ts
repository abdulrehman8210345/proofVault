import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  CreditType,
  PurchaseStatus,
  WebhookEventStatus,
  type UsageMetric,
} from "@/generated/prisma/enums";
import { CHECKOUT_SESSION_MINUTES } from "@/lib/constants";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export const DISPUTE_PACK_PRODUCT_KEY = "DISPUTE_PACK";
const STRIPE_PROVIDER = "stripe";

export async function getCreditBalance(
  userId: string,
  creditType: CreditType,
  db: DbClient = prisma,
): Promise<number> {
  const { _sum } = await db.creditLedger.aggregate({
    where: { userId, creditType },
    _sum: { delta: true },
  });

  return _sum.delta ?? 0;
}

export async function lockUserCredits(db: DbClient, userId: string): Promise<void> {
  await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`credits:${userId}`}, 0))`;
}

export async function appendLedgerEntries(
  entries: Prisma.CreditLedgerUncheckedCreateInput[],
  db: DbClient = prisma,
): Promise<void> {
  if (entries.length === 0) return;
  await db.creditLedger.createMany({ data: entries });
}

export function findClaimLedgerEntries(claimId: string, db: DbClient = prisma) {
  return db.creditLedger.findMany({
    where: { claimId, creditType: CreditType.CLAIM },
    orderBy: { createdAt: "asc" },
  });
}

export async function getUsageCount(
  userId: string,
  metric: UsageMetric,
  periodKey: string,
  db: DbClient = prisma,
): Promise<number> {
  const counter = await db.usageCounter.findUnique({
    where: { userId_metric_periodKey: { userId, metric, periodKey } },
    select: { count: true },
  });

  return counter?.count ?? 0;
}

export function createPurchase(data: Prisma.PurchaseUncheckedCreateInput, db: DbClient = prisma) {
  return db.purchase.create({ data });
}

export function findPurchaseBySessionId(sessionId: string, db: DbClient = prisma) {
  return db.purchase.findUnique({ where: { stripeCheckoutSessionId: sessionId } });
}

export function findPurchaseByPaymentIntent(paymentIntentId: string, db: DbClient = prisma) {
  return db.purchase.findFirst({ where: { stripePaymentIntentId: paymentIntentId } });
}

const ABANDONED_CHECKOUT_AFTER_MS = CHECKOUT_SESSION_MINUTES * 60 * 1000;

export function listPurchases(userId: string, limit: number, db: DbClient = prisma) {
  const abandonedBefore = new Date(Date.now() - ABANDONED_CHECKOUT_AFTER_MS);

  return db.purchase.findMany({
    where: {
      userId,
      OR: [{ status: { not: PurchaseStatus.PENDING } }, { createdAt: { gte: abandonedBefore } }],
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function hasPaidDisputePack(userId: string, db: DbClient = prisma): Promise<boolean> {
  const count = await db.purchase.count({
    where: { userId, productKey: DISPUTE_PACK_PRODUCT_KEY, status: PurchaseStatus.PAID },
  });

  return count > 0;
}

async function moveStatus(
  purchaseId: string,
  from: PurchaseStatus,
  data: Prisma.PurchaseUncheckedUpdateManyInput,
  db: DbClient,
): Promise<boolean> {
  const { count } = await db.purchase.updateMany({ where: { id: purchaseId, status: from }, data });
  return count === 1;
}

export function markPurchasePaid(
  purchaseId: string,
  paymentIntentId: string | null,
  db: DbClient = prisma,
) {
  return moveStatus(
    purchaseId,
    PurchaseStatus.PENDING,
    { status: PurchaseStatus.PAID, paidAt: new Date(), stripePaymentIntentId: paymentIntentId },
    db,
  );
}

export function markPurchaseFailed(purchaseId: string, db: DbClient = prisma) {
  return moveStatus(purchaseId, PurchaseStatus.PENDING, { status: PurchaseStatus.FAILED }, db);
}

export function markPurchaseRefunded(purchaseId: string, db: DbClient = prisma) {
  return moveStatus(purchaseId, PurchaseStatus.PAID, { status: PurchaseStatus.REFUNDED }, db);
}

type WebhookRecord = Awaited<ReturnType<typeof findWebhookEvent>>;

function findWebhookEvent(externalId: string, db: DbClient) {
  return db.webhookEvent.findUnique({
    where: { provider_externalId: { provider: STRIPE_PROVIDER, externalId } },
  });
}

export async function recordWebhookEvent(
  externalId: string,
  type: string,
  db: DbClient = prisma,
): Promise<{ record: NonNullable<WebhookRecord>; isNew: boolean }> {
  const { count } = await db.webhookEvent.createMany({
    data: [{ provider: STRIPE_PROVIDER, externalId, type }],
    skipDuplicates: true,
  });
  const record = await findWebhookEvent(externalId, db);
  if (!record) throw new Error("The webhook event could not be recorded");

  return { record, isNew: count === 1 };
}

export async function finishWebhookEvent(
  id: string,
  status: WebhookEventStatus,
  db: DbClient = prisma,
): Promise<void> {
  await db.webhookEvent.update({
    where: { id },
    data: {
      status,
      processedAt: status === WebhookEventStatus.FAILED ? null : new Date(),
    },
  });
}
