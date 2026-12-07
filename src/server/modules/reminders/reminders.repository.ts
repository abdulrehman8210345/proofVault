import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ReminderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export function findRemindersForItem(userId: string, itemId: string, db: DbClient = prisma) {
  return db.reminder.findMany({ where: { userId, itemId } });
}

export async function createReminders(
  reminders: Prisma.ReminderCreateManyInput[],
  db: DbClient = prisma,
): Promise<void> {
  if (reminders.length === 0) return;
  await db.reminder.createMany({ data: reminders, skipDuplicates: true });
}

export async function moveReminder(
  reminderId: string,
  remindAt: Date,
  db: DbClient = prisma,
): Promise<void> {
  await db.reminder.update({
    where: { id: reminderId },
    data: { remindAt, status: ReminderStatus.PENDING, sentAt: null },
  });
}

export async function cancelPendingReminders(
  where: Prisma.ReminderWhereInput,
  db: DbClient = prisma,
): Promise<number> {
  const { count } = await db.reminder.updateMany({
    where: { ...where, status: ReminderStatus.PENDING },
    data: { status: ReminderStatus.CANCELLED },
  });

  return count;
}

export function listPendingReminders(userId: string, limit: number, db: DbClient = prisma) {
  return db.reminder.findMany({
    where: { userId, status: ReminderStatus.PENDING },
    orderBy: { remindAt: "asc" },
    take: limit,
    include: {
      item: { select: { id: true, name: true, warrantyEndsAt: true, returnDeadline: true } },
      case: { select: { id: true, title: true } },
    },
  });
}

export async function findDueReminderIds(
  now: Date,
  limit: number,
  db: DbClient = prisma,
): Promise<string[]> {
  const reminders = await db.reminder.findMany({
    where: { status: ReminderStatus.PENDING, remindAt: { lte: now } },
    orderBy: { remindAt: "asc" },
    take: limit,
    select: { id: true },
  });

  return reminders.map((reminder) => reminder.id);
}

export function findReminderWithContext(reminderId: string, db: DbClient = prisma) {
  return db.reminder.findUnique({
    where: { id: reminderId },
    include: {
      item: {
        select: { id: true, name: true, status: true, warrantyEndsAt: true, returnDeadline: true },
      },
      user: { select: { email: true, emailRemindersEnabled: true, deletedAt: true } },
    },
  });
}

export async function markReminderSent(
  reminderId: string,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.reminder.updateMany({
    where: { id: reminderId, status: ReminderStatus.PENDING },
    data: { status: ReminderStatus.SENT, sentAt: new Date() },
  });

  return count === 1;
}

export function findReminderForUser(userId: string, reminderId: string, db: DbClient = prisma) {
  return db.reminder.findFirst({ where: { id: reminderId, userId } });
}
