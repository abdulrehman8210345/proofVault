import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { InboundEmailStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export function findUserByInboxToken(inboxToken: string) {
  return prisma.user.findUnique({
    where: { inboxToken },
    select: { id: true, deletedAt: true },
  });
}

export function findInboundEmailByProviderId(providerMessageId: string) {
  return prisma.inboundEmail.findUnique({ where: { providerMessageId } });
}

export function findInboundEmailForUser(userId: string, inboundEmailId: string) {
  return prisma.inboundEmail.findFirst({ where: { id: inboundEmailId, userId } });
}

export function countInboundEmailsSince(userId: string, since: Date): Promise<number> {
  return prisma.inboundEmail.count({ where: { userId, createdAt: { gte: since } } });
}

export async function createInboundEmail(
  data: Prisma.InboundEmailUncheckedCreateInput,
): Promise<{ created: boolean }> {
  try {
    await prisma.inboundEmail.create({ data });
    return { created: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { created: false };
    }
    throw error;
  }
}

export function updateInboundEmailSummary(
  inboundEmailId: string,
  data: { fromAddress: string; subject: string; attachmentCount: number },
  db: DbClient = prisma,
) {
  return db.inboundEmail.update({ where: { id: inboundEmailId }, data });
}

export async function markInboundEmail(
  inboundEmailId: string,
  status: InboundEmailStatus,
  errorMessage: string | null = null,
  db: DbClient = prisma,
): Promise<void> {
  await db.inboundEmail.update({ where: { id: inboundEmailId }, data: { status, errorMessage } });
}

export function findInboundParentDocument(userId: string, inboundEmailId: string) {
  return prisma.document.findFirst({
    where: { userId, inboundEmailId, parentDocumentId: null },
    select: { id: true },
  });
}
