import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { AskScopeType } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

type NewSession = {
  userId: string;
  title: string;
  scopeType: AskScopeType;
  scopeId: string | null;
};

export function createSession(data: NewSession) {
  return prisma.askSession.create({ data });
}

export function findSessionForUser(userId: string, sessionId: string) {
  return prisma.askSession.findFirst({ where: { id: sessionId, userId } });
}

export function findSessionWithMessages(userId: string, sessionId: string) {
  return prisma.askSession.findFirst({
    where: { id: sessionId, userId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export function createMessage(data: Prisma.AskMessageUncheckedCreateInput) {
  return prisma.askMessage.create({ data });
}

export async function touchSession(sessionId: string): Promise<void> {
  await prisma.askSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });
}

export async function findRecentMessages(sessionId: string, limit: number) {
  const messages = await prisma.askMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { role: true, content: true },
  });

  return messages.reverse();
}
