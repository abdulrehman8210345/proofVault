import { CalendarClock, CalendarX2 } from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { daysBetween, parseCalendarDate, startOfTodayUtc } from "@/lib/deadlines";

const SOON_DAYS = 7;
const UPCOMING_DAYS = 30;

type DeadlineChipProps = {
  date: string | null | undefined;
  noun?: string;
};

function describe(daysLeft: number, noun: string): { label: string; tone: StatusTone } {
  if (daysLeft < 0) {
    const ago = Math.abs(daysLeft);
    return { label: `${noun} ended ${ago} ${ago === 1 ? "day" : "days"} ago`, tone: "danger" };
  }
  if (daysLeft === 0) return { label: `${noun} ends today`, tone: "warning" };

  const label = `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`;
  if (daysLeft <= SOON_DAYS) return { label, tone: "warning" };
  return { label, tone: daysLeft <= UPCOMING_DAYS ? "info" : "neutral" };
}

export function DeadlineChip({ date, noun = "Deadline" }: DeadlineChipProps) {
  const deadline = parseCalendarDate(date);
  if (!deadline) return null;

  const daysLeft = daysBetween(startOfTodayUtc(), deadline);
  const { label, tone } = describe(daysLeft, noun);

  return <StatusBadge label={label} tone={tone} icon={daysLeft < 0 ? CalendarX2 : CalendarClock} />;
}
