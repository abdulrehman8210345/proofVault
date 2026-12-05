import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

export async function createAiRun(data: Prisma.AiRunUncheckedCreateInput): Promise<string> {
  const { id } = await prisma.aiRun.create({ data, select: { id: true } });
  return id;
}
