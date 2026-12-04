import "server-only";

import type { BaseMessage } from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import type { z } from "zod";

import { env } from "@/env";
import { AiProvider, type AiRunKind } from "@/generated/prisma/enums";
import { createLogger } from "@/server/logger";

import { getChatModel, getFastModel, getGroqChatModel, getGroqFastModel } from "./models";
import { trackAiRun, usageFromMessage, type AiRunSubject } from "./track-ai-run";

const logger = createLogger({ module: "invoke-structured" });

type ModelTier = "chat" | "fast";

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
};

function buildAttempts(
  tier: ModelTier,
  schema: z.ZodObject,
  schemaName: string,
): ProviderAttempt[] {
  const options = { name: schemaName, includeRaw: true } as const;
  const isChat = tier === "chat";

  const attempts: ProviderAttempt[] = [
    {
      provider: AiProvider.GEMINI,
      model: isChat ? env.GEMINI_CHAT_MODEL : env.GEMINI_FAST_MODEL,
      runnable: (isChat ? getChatModel() : getFastModel()).withStructuredOutput(
        schema,
        options,
      ) as StructuredRunnable,
    },
  ];

  const groqModel = isChat ? getGroqChatModel() : getGroqFastModel();
  if (groqModel) {
    attempts.push({
      provider: AiProvider.GROQ,
      model: isChat ? env.GROQ_CHAT_MODEL : env.GROQ_FAST_MODEL,
      runnable: groqModel.withStructuredOutput(schema, options) as StructuredRunnable,
    });
  }

  return attempts;
}

export async function invokeStructured<TSchema extends z.ZodObject>(
  params: InvokeStructuredParams<TSchema>,
): Promise<z.output<TSchema>> {
  const { tier, schema, schemaName, messages, kind, promptVersion, subject } = params;
  let lastError: unknown;

  for (const attempt of buildAttempts(tier, schema, schemaName)) {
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
          const { raw, parsed } = await attempt.runnable.invoke(messages);
          return { result: schema.parse(parsed) as z.output<TSchema>, usage: usageFromMessage(raw) };
        },
      );
    } catch (error) {
      lastError = error;
      logger.warn(
        { err: error, event: "ai.provider_failed", provider: attempt.provider },
        "AI provider attempt failed",
      );
    }
  }

  throw lastError;
}
