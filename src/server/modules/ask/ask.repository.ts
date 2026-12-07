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

export function listSessionsForUser(userId: string, limit: number, cursor?: string) {
  return prisma.askSession.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, title: true, scopeType: true, scopeId: true, createdAt: true, updatedAt: true },
  });
}

export async function renameSessionForUser(
  userId: string,
  sessionId: string,
  title: string,
): Promise<boolean> {
  const { count } = await prisma.askSession.updateMany({
    where: { id: sessionId, userId },
    data: { title },
  });
  return count > 0;
}

export async function deleteSessionForUser(userId: string, sessionId: string): Promise<boolean> {
  const { count } = await prisma.askSession.deleteMany({ where: { id: sessionId, userId } });
  return count > 0;
}
