import "server-only";

import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";

import { env } from "@/env";

const CHECKPOINT_SCHEMA = "langgraph";

let checkpointerPromise: Promise<PostgresSaver> | null = null;

async function createCheckpointer(): Promise<PostgresSaver> {
  const checkpointer = PostgresSaver.fromConnString(env.DIRECT_URL, { schema: CHECKPOINT_SCHEMA });
  await checkpointer.setup();
  return checkpointer;
}

export function getCheckpointer(): Promise<PostgresSaver> {
  checkpointerPromise ??= createCheckpointer().catch((error: unknown) => {
    checkpointerPromise = null;
    throw error;
  });

  return checkpointerPromise;
}
