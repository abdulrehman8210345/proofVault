import "server-only";

import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export async function findUserDisplayName(
  userId: string,
  db: DbClient = prisma,
): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  return user?.name?.trim() || null;
}

export function findUserContact(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });
}

export function findInboxToken(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({
    where: { id: userId },
    select: { inboxToken: true },
  });
}

export function replaceInboxToken(
  userId: string,
  inboxToken: string,
  db: DbClient = prisma,
) {
  return db.user.update({
    where: { id: userId },
    data: { inboxToken },
    select: { inboxToken: true },
  });
}

export function findAccountDeletionState(
  userId: string,
  db: DbClient = prisma,
) {
  return db.user.findUnique({
    where: { id: userId },
    select: { deletedAt: true },
  });
}

export async function findTimeZone(
  userId: string,
  db: DbClient = prisma,
): Promise<string> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { timezone: true },
  });
  return user?.timezone ?? "UTC";
}

export function findProfile(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      timezone: true,
      emailRemindersEnabled: true,
      inboxToken: true,
      deletedAt: true,
    },
  });
}

export function updateProfileFields(
  userId: string,
  data: { name?: string; timezone?: string; emailRemindersEnabled?: boolean },
  db: DbClient = prisma,
) {
  return db.user.update({
    where: { id: userId },
    data,
    select: { emailRemindersEnabled: true },
  });
}

export async function markDeletionRequested(
  userId: string,
  requestedAt: Date,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.user.updateMany({
    where: { id: userId, deletedAt: null },
    data: { deletedAt: requestedAt },
  });
  return count > 0;
}

export async function clearDeletionRequest(
  userId: string,
  notBefore: Date,
  db: DbClient = prisma,
): Promise<boolean> {
  const { count } = await db.user.updateMany({
    where: { id: userId, deletedAt: { gt: notBefore } },
    data: { deletedAt: null },
  });
  return count > 0;
}
