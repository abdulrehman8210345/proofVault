import "server-only";

import { daysBetween, parseCalendarDate, startOfTodayUtc, toCalendarString } from "@/lib/deadlines";

import type {
  ClaimContext,
  ClaimFacts,
  ClaimStateType,
  ClaimStateUpdate,
  DeadlineFacts,
} from "../claim.state";

function describeDeadline(endsOn: string | null, today: Date): DeadlineFacts {
  const endDate = parseCalendarDate(endsOn);
  if (!endDate) return { endsOn: null, status: "UNKNOWN", daysRemaining: null };

  const daysRemaining = daysBetween(today, endDate);
  return { endsOn, status: daysRemaining >= 0 ? "ACTIVE" : "EXPIRED", daysRemaining };
}

export function computeClaimFacts(context: ClaimContext, today: Date): ClaimFacts {
  const { item, case: claimCase } = context;

  const purchaseDate = parseCalendarDate(item?.purchaseDate);
  const leaseEnd = parseCalendarDate(claimCase?.leaseEnd);

  return {
    today: toCalendarString(today) ?? "",
    item: item && {
      daysSincePurchase: purchaseDate ? daysBetween(purchaseDate, today) : null,
      warranty: describeDeadline(item.warrantyEndsAt, today),
      returnWindow: describeDeadline(item.returnDeadline, today),
    },
    lease: claimCase && {
      leaseStart: claimCase.leaseStart,
      leaseEnd: claimCase.leaseEnd,
      daysSinceLeaseEnd: leaseEnd ? daysBetween(leaseEnd, today) : null,
      depositAmountMinor: claimCase.depositAmountMinor,
      currency: claimCase.currency,
    },
  };
}

export function computeFacts(state: ClaimStateType): ClaimStateUpdate {
  if (!state.context) throw new Error("compute-facts ran before load-context");

  return { facts: computeClaimFacts(state.context, startOfTodayUtc()) };
}
