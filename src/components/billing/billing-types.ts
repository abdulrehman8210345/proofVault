import type { PurchaseStatus } from "@/generated/prisma/enums";

export type BillingEntitlements = {
  plan: "FREE" | "DISPUTE_PACK";
  documents: { used: number; limit: number };
  aiQuestions: { usedToday: number; limit: number };
  claimDrafts: { freeUsed: number; freeLimit: number; credits: number };
  cases: { used: number; limit: number };
  comparisons: { roomsUsed: number; roomsLimit: number | null };
};

export type BillingPurchase = {
  id: string;
  productKey: string;
  amountMinor: number;
  currency: string;
  status: PurchaseStatus;
  paidAt: string | null;
  createdAt: string;
};

export type BillingOverview = {
  entitlements: BillingEntitlements;
  purchases: BillingPurchase[];
};
