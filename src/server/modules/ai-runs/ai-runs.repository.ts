import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

export async function createAiRun(data: Prisma.AiRunUncheckedCreateInput): Promise<void> {
  await prisma.aiRun.create({ data });
}
