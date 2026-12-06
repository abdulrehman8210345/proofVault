import "server-only";

import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

export function findCaseForUser(userId: string, caseId: string, db: DbClient = prisma) {
  return db.case.findFirst({ where: { id: caseId, userId } });
}
