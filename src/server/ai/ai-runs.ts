import "server-only";

import { isAIMessage, type BaseMessage } from "@langchain/core/messages";

import type { AiProvider, AiRunKind } from "@/generated/prisma/enums";
import { AiRunStatus } from "@/generated/prisma/enums";
import { createLogger } from "@/server/logger";
import { createAiRun } from "@/server/modules/ai-runs/ai-runs.repository";

const logger = createLogger({ module: "ai-runs" });

export type AiRunSubject = {
  userId: string;
  subjectType: string;
  subjectId: string;
};

export type AiRunDescriptor = AiRunSubject & {
  kind: AiRunKind;
  provider: AiProvider;
  model: string;
  promptVersion?: string;
};

export type TokenUsage = {
  inputTokens?: number;
  outputTokens?: number;
};

export type TrackedCall<T> = {
  result: T;
  usage?: TokenUsage;
};

export function usageFromMessage(message: BaseMessage): TokenUsage | undefined {
  if (!isAIMessage(message) || !message.usage_metadata) return undefined;

  return {
    inputTokens: message.usage_metadata.input_tokens,
    outputTokens: message.usage_metadata.output_tokens,
  };
}

export async function recordAiRun(
  descriptor: AiRunDescriptor,
  outcome: { status: AiRunStatus; latencyMs: number; usage?: TokenUsage; errorCode?: string },
): Promise<string | null> {
  try {
    return await createAiRun({
      userId: descriptor.userId,
      kind: descriptor.kind,
      provider: descriptor.provider,
      model: descriptor.model,
      promptVersion: descriptor.promptVersion,
      subjectType: descriptor.subjectType,
      subjectId: descriptor.subjectId,
      status: outcome.status,
      latencyMs: outcome.latencyMs,
      inputTokens: outcome.usage?.inputTokens,
      outputTokens: outcome.usage?.outputTokens,
      errorCode: outcome.errorCode,
    });
  } catch (error) {
    logger.warn({ err: error, event: "ai_run.record_failed" }, "Could not record AI run");
    return null;
  }
}

export async function trackAiRun<T>(
  descriptor: AiRunDescriptor,
  call: () => Promise<TrackedCall<T>>,
): Promise<T> {
  const startedAt = Date.now();

  try {
    const { result, usage } = await call();
    await recordAiRun(descriptor, {
      status: AiRunStatus.OK,
      latencyMs: Date.now() - startedAt,
      usage,
    });
    return result;
  } catch (error) {
    await recordAiRun(descriptor, {
      status: AiRunStatus.ERROR,
      latencyMs: Date.now() - startedAt,
      errorCode: error instanceof Error ? error.name : "UnknownError",
    });
    throw error;
  }
}
