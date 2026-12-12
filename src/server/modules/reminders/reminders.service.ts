import "server-only";

import { env } from "@/env";
import { ItemStatus, ReminderStatus, ReminderType } from "@/generated/prisma/enums";
import { daysBetween } from "@/lib/deadlines";
import { getUserToday } from "@/server/modules/users/user-today";
import { prisma } from "@/server/db/client";
import { withTransaction, type DbClient } from "@/server/db/transaction";
import { NotFoundError } from "@/server/errors";
import type { ReminderKind } from "@/server/integrations/email/templates/reminder";
import { findActiveItemsForUser, findItemsForUser } from "@/server/modules/items/items.repository";

import {
  cancelPendingReminders,
  createReminders,
  findDueReminderIds as findDueReminderIdsInDb,
  findReminderForUser,
  findReminderWithContext,
  findRemindersForItem,
  listPendingReminders,
  markReminderSent as markReminderSentInDb,
  moveReminder,
} from "./reminders.repository";
import { planReminders, type SchedulableItem } from "./reminders.schedule";

const DEFAULT_UPCOMING_LIMIT = 50;
const MAX_DUE_REMINDERS_PER_RUN = 1000;

export type SkipReason = "not-pending" | "notifications-off" | "no-longer-relevant";

export type PreparedReminder = {
  reminderId: string;
  to: string;
  kind: ReminderKind;
  itemName: string;
  deadline: string;
  daysLeft: number;
  itemUrl: string;
  settingsUrl: string;
};

export type PrepareReminderResult =
  | { send: true; email: PreparedReminder }
  | { send: false; reason: SkipReason };

export type ScheduledItem = SchedulableItem & { userId: string };

async function syncReminders(
  item: ScheduledItem,
  db: DbClient,
  reviveCancelled = false,
): Promise<void> {
  const planned = planReminders(item, await getUserToday(item.userId));
  const existing = await findRemindersForItem(item.userId, item.id, db);
  const existingByKey = new Map(existing.map((reminder) => [reminder.dedupeKey, reminder]));
  const plannedKeys = new Set(planned.map((reminder) => reminder.dedupeKey));

  const toCreate = planned.filter((reminder) => !existingByKey.has(reminder.dedupeKey));
  const toMove = planned.flatMap((reminder) => {
    const current = existingByKey.get(reminder.dedupeKey);
    const dateChanged = current && current.remindAt.getTime() !== reminder.remindAt.getTime();
    return current && dateChanged ? [{ id: current.id, remindAt: reminder.remindAt }] : [];
  });
  const movedIds = new Set(toMove.map((reminder) => reminder.id));
  const toRevive = reviveCancelled
    ? planned.flatMap((reminder) => {
        const current = existingByKey.get(reminder.dedupeKey);
        const isCancelled = current?.status === ReminderStatus.CANCELLED;
        return current && isCancelled && !movedIds.has(current.id)
          ? [{ id: current.id, remindAt: reminder.remindAt }]
          : [];
      })
    : [];
  const staleIds = existing
    .filter((reminder) => reminder.status === ReminderStatus.PENDING)
    .filter((reminder) => !plannedKeys.has(reminder.dedupeKey))
    .map((reminder) => reminder.id);

  await createReminders(
    toCreate.map((reminder) => ({ ...reminder, userId: item.userId, itemId: item.id })),
    db,
  );
  for (const { id, remindAt } of [...toMove, ...toRevive]) await moveReminder(id, remindAt, db);
  if (staleIds.length > 0) await cancelPendingReminders({ id: { in: staleIds } }, db);
}

export function scheduleForItem(item: ScheduledItem, db?: DbClient): Promise<void> {
  return db ? syncReminders(item, db) : withTransaction((tx) => syncReminders(item, tx));
}

export async function scheduleRemindersForItems(
  userId: string,
  itemIds: string[],
): Promise<{ scheduledItemCount: number }> {
  if (itemIds.length === 0) return { scheduledItemCount: 0 };

  const items = await findItemsForUser(userId, itemIds);
  await withTransaction(async (tx) => {
    for (const item of items) await syncReminders(item, tx);
  });

  return { scheduledItemCount: items.length };
}

export async function rescheduleRemindersForUser(userId: string): Promise<void> {
  const items = await findActiveItemsForUser(userId);
  await withTransaction(async (tx) => {
    for (const item of items) await syncReminders(item, tx, true);
  });
}

export async function cancelForItem(userId: string, itemId: string, db?: DbClient) {
  return cancelPendingReminders({ userId, itemId }, db ?? prisma);
}

export function listUpcoming(userId: string, limit: number = DEFAULT_UPCOMING_LIMIT) {
  return listPendingReminders(userId, limit);
}

export async function cancelReminder(userId: string, reminderId: string): Promise<void> {
  const cancelled = await cancelPendingReminders({ id: reminderId, userId });
  if (cancelled > 0) return;

  const reminder = await findReminderForUser(userId, reminderId);
  if (!reminder) throw new NotFoundError();
}

export function findDueReminderIds(now: Date = new Date()): Promise<string[]> {
  return findDueReminderIdsInDb(now, MAX_DUE_REMINDERS_PER_RUN);
}

function readDeadline(
  type: ReminderType,
  item: { warrantyEndsAt: Date | null; returnDeadline: Date | null },
): { kind: ReminderKind; date: Date | null } | null {
  if (type === ReminderType.WARRANTY_EXPIRY) return { kind: "warranty", date: item.warrantyEndsAt };
  if (type === ReminderType.RETURN_DEADLINE) return { kind: "return", date: item.returnDeadline };
  return null;
}

function formatCalendarDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export async function prepareReminderEmail(reminderId: string): Promise<PrepareReminderResult> {
  const reminder = await findReminderWithContext(reminderId);
  if (!reminder || reminder.status !== ReminderStatus.PENDING) {
    return { send: false, reason: "not-pending" };
  }

  const { user, item } = reminder;
  if (user.deletedAt || !user.emailRemindersEnabled) {
    await cancelPendingReminders({ id: reminderId });
    return { send: false, reason: "notifications-off" };
  }

  const today = await getUserToday(reminder.userId);
  const deadline = item ? readDeadline(reminder.type, item) : null;

  if (!item || item.status !== ItemStatus.ACTIVE || !deadline?.date || deadline.date < today) {
    await cancelPendingReminders({ id: reminderId });
    return { send: false, reason: "no-longer-relevant" };
  }

  return {
    send: true,
    email: {
      reminderId,
      to: user.email,
      kind: deadline.kind,
      itemName: item.name,
      deadline: formatCalendarDate(deadline.date),
      daysLeft: daysBetween(today, deadline.date),
      itemUrl: `${env.APP_URL}/vault/${item.id}`,
      settingsUrl: `${env.APP_URL}/settings`,
    },
  };
}

export function markReminderSent(reminderId: string): Promise<boolean> {
  return markReminderSentInDb(reminderId);
}
