import { daysBetween, parseCalendarDate } from "./deadlines";

export type DeadlineStatus = "ACTIVE" | "EXPIRED" | "UNKNOWN";

export type DeadlineFacts = {
  endsOn: string | null;
  status: DeadlineStatus;
  daysRemaining: number | null;
};

export type ItemDateFacts = {
  purchaseDate: string | null;
  daysSincePurchase: number | null;
  warranty: DeadlineFacts;
  returnWindow: DeadlineFacts;
};

type ItemDates = {
  purchaseDate: string | null;
  warrantyEndsAt: string | null;
  returnDeadline: string | null;
};

export function describeDeadline(endsOn: string | null, today: Date): DeadlineFacts {
  const endDate = parseCalendarDate(endsOn);
  if (!endDate) return { endsOn: null, status: "UNKNOWN", daysRemaining: null };

  const daysRemaining = daysBetween(today, endDate);
  return { endsOn, status: daysRemaining >= 0 ? "ACTIVE" : "EXPIRED", daysRemaining };
}

export function computeItemDateFacts(item: ItemDates, today: Date): ItemDateFacts {
  const purchaseDate = parseCalendarDate(item.purchaseDate);

  return {
    purchaseDate: item.purchaseDate,
    daysSincePurchase: purchaseDate ? daysBetween(purchaseDate, today) : null,
    warranty: describeDeadline(item.warrantyEndsAt, today),
    returnWindow: describeDeadline(item.returnDeadline, today),
  };
}
