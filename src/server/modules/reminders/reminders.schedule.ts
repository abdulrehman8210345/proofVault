import { ItemStatus, ReminderType } from "@/generated/prisma/enums";
import { REMINDER_OFFSETS_DAYS } from "@/lib/constants";
import { shiftCalendarDays, startOfTodayUtc } from "@/lib/deadlines";

export type SchedulableItem = {
  id: string;
  status: ItemStatus;
  warrantyEndsAt: Date | null;
  returnDeadline: Date | null;
};

export type PlannedReminder = {
  type: ReminderType;
  remindAt: Date;
  dedupeKey: string;
};

const DEADLINES = [
  { type: ReminderType.WARRANTY_EXPIRY, label: "warranty", read: (item: SchedulableItem) => item.warrantyEndsAt },
  { type: ReminderType.RETURN_DEADLINE, label: "return", read: (item: SchedulableItem) => item.returnDeadline },
] as const;

export function planReminders(
  item: SchedulableItem,
  today: Date = startOfTodayUtc(),
): PlannedReminder[] {
  if (item.status !== ItemStatus.ACTIVE) return [];

  return DEADLINES.flatMap(({ type, label, read }) => {
    const deadline = read(item);
    if (!deadline) return [];

    return REMINDER_OFFSETS_DAYS.flatMap((offsetDays) => {
      const remindAt = shiftCalendarDays(deadline, -offsetDays);
      if (remindAt < today) return [];

      return [{ type, remindAt, dedupeKey: `item:${item.id}:${label}:${offsetDays}d` }];
    });
  });
}
