import { UTCDate } from "@date-fns/utc";
import { addDays, addMonths } from "date-fns";

const ISO_CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCalendarDate(
  value: string | null | undefined,
): Date | null {
  if (!value || !ISO_CALENDAR_DATE.test(value)) return null;

  const date = new Date(`${value}T00:00:00Z`);
  const isRealDate =
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);

  return isRealDate ? date : null;
}

function isPositiveInteger(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function startOfTodayUtc(now: Date = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export function startOfTodayLocal(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function startOfTodayIn(timeZone: string, now: Date = new Date()): Date {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    return parseCalendarDate(parts) ?? startOfTodayUtc(now);
  } catch {
    return startOfTodayUtc(now);
  }
}

const MILLISECONDS_PER_DAY = 86_400_000;

export function toCalendarString(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MILLISECONDS_PER_DAY);
}

export function shiftCalendarDays(date: Date, days: number): Date {
  return new Date(addDays(new UTCDate(date), days).getTime());
}

export function computeWarrantyEndsAt(
  purchaseDate: Date | null,
  warrantyMonths: number | null | undefined,
): Date | null {
  if (!purchaseDate || !isPositiveInteger(warrantyMonths)) return null;

  return new Date(
    addMonths(new UTCDate(purchaseDate), warrantyMonths).getTime(),
  );
}

export function computeReturnDeadline(
  purchaseDate: Date | null,
  returnWindowDays: number | null | undefined,
): Date | null {
  if (!purchaseDate || !isPositiveInteger(returnWindowDays)) return null;

  return shiftCalendarDays(purchaseDate, returnWindowDays);
}
