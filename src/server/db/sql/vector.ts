import "server-only";

import { EMBEDDING_DIMENSIONS } from "@/lib/constants";

export function toVectorLiteral(embedding: number[]): string {
  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Embedding has ${embedding.length} dimensions, expected ${EMBEDDING_DIMENSIONS}`,
    );
  }
  return `[${embedding.join(",")}]`;
}
