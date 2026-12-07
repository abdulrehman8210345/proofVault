"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useEffect, useState } from "react";

import { Panel, PanelHeader } from "@/components/app/panel";
import { UsageMeter } from "@/components/app/usage-meter";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PurchaseStatus } from "@/generated/prisma/enums";
import { apiFetch } from "@/lib/api/client";
import { DISPUTE_PACK_BONUS, FREE_PLAN_LIMITS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { DISPUTE_PACK_PRICE } from "@/lib/marketing-content";
import { queryKeys } from "@/lib/query/query-keys";

import type { BillingOverview, BillingPurchase } from "./billing-types";

const POLL_INTERVAL_MS = 2500;
const POLL_WINDOW_MS = 45_000;

const PACK_FEATURES = [
  `${FREE_PLAN_LIMITS.documents + DISPUTE_PACK_BONUS.documents} documents`,
  `${DISPUTE_PACK_BONUS.aiQuestionsPerDay} Ask questions a day`,
  `${FREE_PLAN_LIMITS.claimDrafts + DISPUTE_PACK_BONUS.claimDrafts} claim letters`,
  `${FREE_PLAN_LIMITS.cases + DISPUTE_PACK_BONUS.cases} rental cases`,
  "Photo comparison for every room",
];

const PURCHASE_STATUS = {
  PENDING: { label: "Pending", tone: "info", icon: LoaderCircle, spin: true },
  PAID: { label: "Paid", tone: "success", icon: CircleCheck },
  FAILED: { label: "Failed", tone: "danger", icon: CircleX },
  REFUNDED: { label: "Refunded", tone: "neutral", icon: Info },
} as const;

function formatAmount(purchase: BillingPurchase): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: purchase.currency,
  }).format(purchase.amountMinor / 100);
}

function CheckoutBanner({
  state,
  planReady,
}: {
  state: "success" | "cancelled";
  planReady: boolean;
}) {
  if (state === "cancelled") {
    return (
      <Alert role="status">
        <Info aria-hidden />
        <AlertTitle>Checkout cancelled</AlertTitle>
        <AlertDescription>
          Nothing was charged. You can try again whenever you like.
        </AlertDescription>
      </Alert>
    );
  }

  return planReady ? (
    <Alert role="status">
      <CircleCheck aria-hidden />
      <AlertTitle>Thank you, your Dispute Pack is active</AlertTitle>
      <AlertDescription>Your new limits are shown below.</AlertDescription>
    </Alert>
  ) : (
    <Alert role="status">
      <LoaderCircle className="animate-spin" aria-hidden />
      <AlertTitle>Confirming your payment</AlertTitle>
      <AlertDescription>
        This page updates as soon as the payment is confirmed. It usually takes
        a few seconds.
      </AlertDescription>
    </Alert>
  );
}

export function BillingView() {
  const [checkout, setCheckout] = useQueryState(
    "checkout",
    parseAsStringLiteral(["success", "cancelled"] as const),
  );
  const [pollUntil] = useState(() => Date.now() + POLL_WINDOW_MS);

  const query = useQuery({
    queryKey: queryKeys.billing.overview(),
    queryFn: ({ signal }) =>
      apiFetch<BillingOverview>("/api/billing", { signal }),
    refetchInterval: (current) => {
      const paid = current.state.data?.entitlements.plan === "DISPUTE_PACK";
      return checkout === "success" && !paid && Date.now() < pollUntil
        ? POLL_INTERVAL_MS
        : false;
    },
  });

  const buy = useMutation({
    mutationFn: () =>
      apiFetch<{ url: string }>("/api/billing/checkout", { method: "POST" }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

  useEffect(() => {
    if (checkout === null) return;
    const clear = setTimeout(() => void setCheckout(null), 60_000);
    return () => clearTimeout(clear);
  }, [checkout, setCheckout]);

  if (query.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="We could not load your billing details"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { entitlements, purchases } = query.data;
  const hasPack = entitlements.plan === "DISPUTE_PACK";
  const { claimDrafts, comparisons } = entitlements;

  return (
    <div className="space-y-6">
      {checkout ? (
        <CheckoutBanner state={checkout} planReady={hasPack} />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel className="space-y-5 bg-gradient-to-br from-card via-card to-lime/20 p-6">
          <div className="space-y-1">
            <p className="font-mono text-[11px] tracking-widest text-teal/60 uppercase">
              Your plan
            </p>
            <h2 className="text-3xl">{hasPack ? "Dispute Pack" : "Free"}</h2>
            <p className="text-sm text-muted-foreground">
              {hasPack
                ? "Thank you. Your extra limits are active and never expire."
                : "Great for keeping receipts safe. Upgrade when you need to make a claim."}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">The Dispute Pack includes</p>
            <ul className="space-y-2 text-sm">
              {PACK_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <ShieldCheck
                    className="size-4 shrink-0 text-teal"
                    aria-hidden
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <Button
              className="h-11 w-full rounded-full"
              disabled={buy.isPending}
              onClick={() => buy.mutate()}
            >
              {buy.isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden />
              ) : null}
              {hasPack
                ? `Buy another Dispute Pack, ${DISPUTE_PACK_PRICE}`
                : `Get the Dispute Pack, ${DISPUTE_PACK_PRICE}`}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              One-time payment, no subscription. Payments run in Stripe test
              mode: use card 4242 4242 4242 4242 with any future date and CVC.
            </p>
          </div>
        </Panel>

        <Panel className="space-y-5 p-6">
          <h2 className="font-heading text-lg font-semibold">Usage</h2>
          <div className="space-y-5">
            <UsageMeter
              label="Documents"
              used={entitlements.documents.used}
              limit={entitlements.documents.limit}
            />
            <UsageMeter
              label="Ask questions today"
              used={entitlements.aiQuestions.usedToday}
              limit={entitlements.aiQuestions.limit}
            />
            <UsageMeter
              label="Claim letters"
              used={claimDrafts.freeUsed}
              limit={claimDrafts.freeLimit}
              detail={
                claimDrafts.credits > 0
                  ? `+ ${claimDrafts.credits} from packs`
                  : undefined
              }
            />
            <UsageMeter
              label="Rental cases"
              used={entitlements.cases.used}
              limit={entitlements.cases.limit}
            />
            <UsageMeter
              label="Photo comparison rooms"
              used={comparisons.roomsUsed}
              limit={comparisons.roomsLimit}
              detail={
                comparisons.roomsLimit === null ? "(unlimited)" : undefined
              }
            />
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Purchase history"
          description="Every payment, newest first."
        />
        {purchases.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ShieldCheck}
              title="No purchases yet"
              description="Your payments will appear here."
            />
          </div>
        ) : (
          <ul className="divide-y divide-teal/10 border-t border-teal/10">
            {purchases.map((purchase) => (
              <li
                key={purchase.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="space-y-0.5">
                  <p className="font-medium">Dispute Pack</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(purchase.paidAt ?? purchase.createdAt)} ·{" "}
                    {formatAmount(purchase)}
                  </p>
                </div>
                <StatusBadge
                  {...PURCHASE_STATUS[purchase.status as PurchaseStatus]}
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
