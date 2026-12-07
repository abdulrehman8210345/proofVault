import "server-only";

import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export async function findUserDisplayName(
  userId: string,
  db: DbClient = prisma,
): Promise<string | null> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { name: true } });
  return user?.name?.trim() || null;
}

export function findUserContact(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
}

export function findInboxToken(userId: string, db: DbClient = prisma) {
  return db.user.findUnique({ where: { id: userId }, select: { inboxToken: true } });
}

export function replaceInboxToken(userId: string, inboxToken: string, db: DbClient = prisma) {
  return db.user.update({ where: { id: userId }, data: { inboxToken }, select: { inboxToken: true } });
}
