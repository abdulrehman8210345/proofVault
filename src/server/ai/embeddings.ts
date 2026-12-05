import "server-only";

import { env } from "@/env";
import { AiProvider, AiRunKind } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS, EMBEDDING_DIMENSIONS } from "@/lib/constants";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { trackAiRun, type AiRunSubject } from "./ai-runs";
import { getEmbeddings } from "./models";

const logger = createLogger({ module: "embeddings" });

const EMBEDDING_BATCH_SIZE = 50;

export type EmbeddingMetadata = {
  embeddingModel: string;
  embeddingDimensions: number;
};

export function getEmbeddingMetadata(): EmbeddingMetadata {
  return { embeddingModel: env.GEMINI_EMBEDDING_MODEL, embeddingDimensions: EMBEDDING_DIMENSIONS };
}

function formatDocument(text: string): string {
  return `title: none | text: ${text}`;
}

function formatQuery(text: string): string {
  return `task: search result | query: ${text}`;
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Embedding request timed out")), AI_CALL_TIMEOUT_MS);
  });

  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

function assertValidVectors(vectors: number[][], expectedCount: number): void {
  if (vectors.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} embeddings but received ${vectors.length}`);
  }

  const badVector = vectors.find((vector) => vector.length !== EMBEDDING_DIMENSIONS);
  if (badVector) {
    throw new Error(`Embedding has ${badVector.length} dimensions, expected ${EMBEDDING_DIMENSIONS}`);
  }
}

async function embedTracked(
  texts: string[],
  subject: AiRunSubject,
  embed: (inputs: string[]) => Promise<number[][]>,
): Promise<number[][]> {
  try {
    return await trackAiRun(
      {
        ...subject,
        kind: AiRunKind.EMBED,
        provider: AiProvider.GEMINI,
        model: env.GEMINI_EMBEDDING_MODEL,
      },
      async () => {
        const vectors = await withTimeout(embed(texts));
        assertValidVectors(vectors, texts.length);
        return { result: vectors };
      },
    );
  } catch (error) {
    logger.error({ err: error, event: "ai.embedding_failed" }, "Embedding request failed");
    throw new ProviderError();
  }
}

export async function embedDocumentTexts(
  texts: string[],
  subject: AiRunSubject,
): Promise<number[][]> {
  const embeddings = getEmbeddings();
  const vectors: number[][] = [];

  for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(start, start + EMBEDDING_BATCH_SIZE).map(formatDocument);
    vectors.push(...(await embedTracked(batch, subject, (inputs) => embeddings.embedDocuments(inputs))));
  }

  return vectors;
}

export async function embedSearchQuery(query: string, subject: AiRunSubject): Promise<number[]> {
  const embeddings = getEmbeddings();
  const [vector] = await embedTracked([formatQuery(query)], subject, (inputs) =>
    embeddings.embedDocuments(inputs),
  );

  return vector;
}
