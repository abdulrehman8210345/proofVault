import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";

export type DbClient = Prisma.TransactionClient;

export function withTransaction<T>(work: (tx: DbClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(work);
}
