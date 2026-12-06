import "server-only";

import type { DocumentKind } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import type { DbClient } from "@/server/db/transaction";

type UpdateChunkLinksParams = {
  userId: string;
  documentId: string;
  itemId: string | null;
  caseId: string | null;
  kind: DocumentKind;
  db?: DbClient;
};

export async function updateChunkLinks({
  userId,
  documentId,
  itemId,
  caseId,
  kind,
  db = prisma,
}: UpdateChunkLinksParams): Promise<void> {
  await db.$executeRaw`
    UPDATE "chunks"
    SET "item_id" = ${itemId},
        "case_id" = ${caseId},
        "kind" = ${kind}::"DocumentKind",
        "updated_at" = now()
    WHERE "document_id" = ${documentId}
      AND "user_id" = ${userId}
  `;
}
