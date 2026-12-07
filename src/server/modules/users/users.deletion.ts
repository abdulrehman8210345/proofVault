import "server-only";

import { getCheckpointer } from "@/server/ai/graphs/checkpointer";
import { prisma } from "@/server/db/client";
import { deleteObjectsByPrefix } from "@/server/integrations/storage";
import { createLogger } from "@/server/logger";

const TRANSACTION_TIMEOUT_MS = 120_000;

export type AccountSnapshot = {
  email: string;
  name: string | null;
  deletedAt: Date;
};

export async function readDeletionSnapshot(userId: string): Promise<AccountSnapshot | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, deletedAt: true },
  });

  return user?.deletedAt ? { email: user.email, name: user.name, deletedAt: user.deletedAt } : null;
}

export async function deleteUserFiles(userId: string): Promise<number> {
  return deleteObjectsByPrefix(`u/${userId}/`);
}

export async function deleteClaimGraphState(userId: string): Promise<void> {
  const claims = await prisma.claim.findMany({ where: { userId }, select: { graphThreadId: true } });
  const checkpointer = await getCheckpointer();

  for (const { graphThreadId } of claims) {
    if (graphThreadId) await checkpointer.deleteThread(graphThreadId);
  }
}

export async function deleteUserRows(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return;

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.allow_evidence_delete', 'on', true)`;

      const where = { userId };
      await tx.creditLedger.deleteMany({ where });
      await tx.claimRevision.deleteMany({ where: { claim: where } });
      await tx.claim.deleteMany({ where });
      await tx.photoComparison.deleteMany({ where });
      await tx.reminder.deleteMany({ where });
      await tx.askSession.deleteMany({ where });
      await tx.chunk.deleteMany({ where });
      await tx.document.deleteMany({ where });
      await tx.inboundEmail.deleteMany({ where });
      await tx.item.deleteMany({ where });
      await tx.case.deleteMany({ where });
      await tx.purchase.deleteMany({ where });
      await tx.usageCounter.deleteMany({ where });
      await tx.evidenceEvent.deleteMany({ where });
      await tx.aiRun.deleteMany({ where });
      await tx.verificationToken.deleteMany({ where: { identifier: user.email } });
      await tx.user.delete({ where: { id: userId } });
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );

  createLogger({ module: "users" }).info({ event: "users.account_deleted", userId }, "Account deleted");
}
