import "server-only";

import { randomUUID } from "node:crypto";

import { Prisma } from "@/generated/prisma/client";
import type { DocumentKind } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";

import { toVectorLiteral } from "./vector";

export type ChunkInput = {
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
  tokenCount: number;
  embedding: number[];
  metadata: Record<string, unknown>;
};

type InsertChunksParams = {
  userId: string;
  documentId: string;
  itemId: string | null;
  caseId: string | null;
  kind: DocumentKind;
  chunks: ChunkInput[];
};

export async function insertChunks({
  userId,
  documentId,
  itemId,
  caseId,
  kind,
  chunks,
}: InsertChunksParams): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.chunk.deleteMany({ where: { documentId, userId } });

    if (chunks.length === 0) return;

    const rows = chunks.map(
      (chunk) => Prisma.sql`(
        ${randomUUID()}, ${userId}, ${documentId}, ${itemId}, ${caseId},
        ${kind}::"DocumentKind", ${chunk.chunkIndex}, ${chunk.pageNumber},
        ${chunk.content}, ${chunk.tokenCount},
        ${toVectorLiteral(chunk.embedding)}::vector,
        ${JSON.stringify(chunk.metadata)}::jsonb,
        now()
      )`,
    );

    await tx.$executeRaw`
      INSERT INTO "chunks" (
        "id", "user_id", "document_id", "item_id", "case_id",
        "kind", "chunk_index", "page_number",
        "content", "token_count", "embedding", "metadata", "updated_at"
      )
      VALUES ${Prisma.join(rows)}
    `;
  });
}
