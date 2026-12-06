import "server-only";

import { isAIMessage, type BaseMessage } from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import { z } from "zod";

import { env } from "@/env";
import { AiProvider, type AiRunKind } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS } from "@/lib/constants";
import { createLogger } from "@/server/logger";

import { trackAiRun, usageFromMessage, type AiRunSubject } from "./ai-runs";
import { getFastModel, getGroqFallbackModel, getReasoningModel } from "./models";

const logger = createLogger({ module: "invoke-structured" });

const GROQ_ATTEMPTS = 2;
const MAX_RATE_LIMIT_WAIT_MS = 10_000;
const RATE_LIMIT_PADDING_MS = 250;
const RETRY_HINT_PATTERN = /try again in ([\d.]+)(ms|s)\b/i;

type ModelTier = "reasoning" | "fast";

type StructuredRunnable = Runnable<BaseMessage[], { raw: BaseMessage; parsed: unknown }>;

type ProviderAttempt = {
  provider: AiProvider;
  model: string;
  runnable: StructuredRunnable;
};

type InvokeStructuredParams<TSchema extends z.ZodObject> = {
  tier: ModelTier;
  schema: TSchema;
  schemaName: string;
  messages: BaseMessage[];
  kind: AiRunKind;
  promptVersion: string;
  subject: AiRunSubject;
  timeoutMs?: number;
};

function rateLimitWaitMs(error: unknown): number {
  const match = RETRY_HINT_PATTERN.exec(error instanceof Error ? error.message : "");
  if (!match) return 0;

  const hintMs = Number(match[1]) * (match[2].toLowerCase() === "ms" ? 1 : 1000);
  return Math.min(Math.ceil(hintMs) + RATE_LIMIT_PADDING_MS, MAX_RATE_LIMIT_WAIT_MS);
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function stripNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripNulls);
  if (value === null || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== null)
      .map(([key, entry]) => [key, stripNulls(entry)]),
  );
}

function readStructuredPayload(raw: BaseMessage, parsed: unknown): unknown {
  if (parsed !== null && parsed !== undefined) return parsed;

  if (isAIMessage(raw) && raw.tool_calls?.[0]) return raw.tool_calls[0].args;

  try {
    return JSON.parse(raw.text);
  } catch {
    return null;
  }
}

function buildAttempts(
  tier: ModelTier,
  schema: z.ZodObject,
  schemaName: string,
): ProviderAttempt[] {
  const options = { name: schemaName, includeRaw: true } as const;
  const modelSchema = z.toJSONSchema(schema);
  const isReasoning = tier === "reasoning";

  const attempts: ProviderAttempt[] = [
    {
      provider: AiProvider.GEMINI,
      model: isReasoning ? env.GEMINI_CHAT_MODEL : env.GEMINI_FAST_MODEL,
      runnable: (isReasoning ? getReasoningModel() : getFastModel()).withStructuredOutput(
        modelSchema,
        options,
      ) as StructuredRunnable,
    },
  ];

  const groqModel = getGroqFallbackModel();
  if (groqModel) {
    const groqRunnable = groqModel.withStructuredOutput(modelSchema, options) as StructuredRunnable;

    for (let attempt = 0; attempt < GROQ_ATTEMPTS; attempt += 1) {
      attempts.push({ provider: AiProvider.GROQ, model: env.GROQ_MODEL, runnable: groqRunnable });
    }
  }

  return attempts;
}

export async function invokeStructured<TSchema extends z.ZodObject>(
  params: InvokeStructuredParams<TSchema>,
): Promise<z.output<TSchema>> {
  const {
    tier,
    schema,
    schemaName,
    messages,
    kind,
    promptVersion,
    subject,
    timeoutMs = AI_CALL_TIMEOUT_MS,
  } = params;
  let lastError: unknown;

  const attempts = buildAttempts(tier, schema, schemaName);

  for (const [index, attempt] of attempts.entries()) {
    try {
      return await trackAiRun(
        {
          ...subject,
          kind,
          provider: attempt.provider,
          model: attempt.model,
          promptVersion,
        },
        async () => {
          const { raw, parsed } = await attempt.runnable.invoke(messages, {
            timeout: timeoutMs,
          });

          return {
            result: schema.parse(stripNulls(readStructuredPayload(raw, parsed))) as z.output<TSchema>,
            usage: usageFromMessage(raw),
          };
        },
      );
    } catch (error) {
      lastError = error;
      logger.warn(
        { err: error, event: "ai.provider_failed", provider: attempt.provider },
        "AI provider attempt failed",
      );

      const hasNextAttempt = index < attempts.length - 1;
      if (hasNextAttempt) await sleep(rateLimitWaitMs(error));
    }
  }

  throw lastError;
}
