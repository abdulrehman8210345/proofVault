import "server-only";

import { daysBetween, parseCalendarDate, startOfTodayUtc, toCalendarString } from "@/lib/deadlines";
import { computeItemDateFacts } from "@/lib/item-date-facts";

import type { ClaimContext, ClaimFacts, ClaimStateType, ClaimStateUpdate } from "../claim.state";

export function computeClaimFacts(context: ClaimContext, today: Date): ClaimFacts {
  const { item, case: claimCase } = context;
  const leaseEnd = parseCalendarDate(claimCase?.leaseEnd);

  return {
    today: toCalendarString(today) ?? "",
    item: item && computeItemDateFacts(item, today),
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
