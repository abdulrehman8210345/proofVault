import "server-only";

import { HumanMessage, isAIMessage, type BaseMessage } from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import { z } from "zod";

import { env } from "@/env";
import { AiProvider, type AiRunKind } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS, GROQ_VISION_MAX_OUTPUT_TOKENS } from "@/lib/constants";
import { createLogger } from "@/server/logger";

import { trackAiRun, usageFromMessage, type AiRunSubject } from "./ai-runs";
import {
  getFastModel,
  getGroqFallbackModel,
  getGroqVisionFallbackModel,
  getReasoningModel,
  getVisionModel,
} from "./models";

const logger = createLogger({ module: "invoke-structured" });

const DEFAULT_GROQ_ATTEMPTS = 2;
const DEFAULT_MAX_RATE_LIMIT_WAIT_MS = 10_000;
const RATE_LIMIT_PADDING_MS = 250;
const RETRY_HINT_PATTERN = /try again in ([\d.]+)(ms|s)\b/i;

type ModelTier = "reasoning" | "fast" | "vision";

type StructuredRunnable = Runnable<BaseMessage[], { raw: BaseMessage; parsed: unknown }>;

type ProviderAttempt = {
  provider: AiProvider;
  model: string;
  runnable: StructuredRunnable;
  extraMessages?: BaseMessage[];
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
  onModel?: (model: string) => void;
  maxRateLimitWaitMs?: number;
  groqAttempts?: number;
};

function rateLimitWaitMs(error: unknown, maxWaitMs: number): number {
  const match = RETRY_HINT_PATTERN.exec(error instanceof Error ? error.message : "");
  if (!match) return 0;

  const hintMs = Number(match[1]) * (match[2].toLowerCase() === "ms" ? 1 : 1000);
  return Math.min(Math.ceil(hintMs) + RATE_LIMIT_PADDING_MS, maxWaitMs);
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

function modelsFor(tier: ModelTier) {
  if (tier === "vision") {
    return {
      gemini: getVisionModel(),
      geminiName: env.GEMINI_VISION_MODEL,
      groq: getGroqVisionFallbackModel({ maxOutputTokens: GROQ_VISION_MAX_OUTPUT_TOKENS }),
      groqName: env.GROQ_VISION_MODEL,
    };
  }

  return {
    gemini: tier === "reasoning" ? getReasoningModel() : getFastModel(),
    geminiName: tier === "reasoning" ? env.GEMINI_CHAT_MODEL : env.GEMINI_FAST_MODEL,
    groq: getGroqFallbackModel(),
    groqName: env.GROQ_MODEL,
  };
}

function buildAttempts(
  tier: ModelTier,
  schema: z.ZodObject,
  schemaName: string,
  groqAttempts: number,
): ProviderAttempt[] {
  const options = { name: schemaName, includeRaw: true } as const;
  const modelSchema = z.toJSONSchema(schema);
  const { gemini, geminiName, groq, groqName } = modelsFor(tier);

  const attempts: ProviderAttempt[] = [
    {
      provider: AiProvider.GEMINI,
      model: geminiName,
      runnable: gemini.withStructuredOutput(modelSchema, options) as StructuredRunnable,
    },
  ];

  if (groq) {
    const usesJsonMode = tier === "vision";
    const groqRunnable = groq.withStructuredOutput(
      modelSchema,
      usesJsonMode ? { ...options, method: "jsonMode" } : options,
    ) as StructuredRunnable;
    const extraMessages = usesJsonMode
      ? [new HumanMessage(`Reply with only a JSON object that matches this JSON Schema:
${JSON.stringify(modelSchema)}`)]
      : undefined;

    for (let attempt = 0; attempt < groqAttempts; attempt += 1) {
      attempts.push({ provider: AiProvider.GROQ, model: groqName, runnable: groqRunnable, extraMessages });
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
    onModel,
    maxRateLimitWaitMs = DEFAULT_MAX_RATE_LIMIT_WAIT_MS,
    groqAttempts = DEFAULT_GROQ_ATTEMPTS,
  } = params;
  let lastError: unknown;

  const attempts = buildAttempts(tier, schema, schemaName, groqAttempts);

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
          const { raw, parsed } = await attempt.runnable.invoke([...messages, ...(attempt.extraMessages ?? [])], {
            timeout: timeoutMs,
          });

          const result = schema.parse(stripNulls(readStructuredPayload(raw, parsed))) as z.output<TSchema>;
          onModel?.(attempt.model);

          return { result, usage: usageFromMessage(raw) };
        },
      );
    } catch (error) {
      lastError = error;
      logger.warn(
        { err: error, event: "ai.provider_failed", provider: attempt.provider },
        "AI provider attempt failed",
      );

      const hasNextAttempt = index < attempts.length - 1;
      if (hasNextAttempt) await sleep(rateLimitWaitMs(error, maxRateLimitWaitMs));
    }
  }

  throw lastError;
}
