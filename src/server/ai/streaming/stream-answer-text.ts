import "server-only";

import type { AIMessageChunk, BaseMessage } from "@langchain/core/messages";

import { env } from "@/env";
import { AiProvider, AiRunKind, AiRunStatus } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS, ASK_FIRST_TOKEN_TIMEOUT_MS } from "@/lib/constants";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { recordAiRun, usageFromMessage, type AiRunSubject } from "../ai-runs";
import { getGroqFallbackModel, getReasoningModel } from "../models";
import { NOT_FOUND_MARKER, PROMPT_VERSION } from "../prompts/answer-with-citations.prompt";

const logger = createLogger({ module: "stream-answer-text" });

const MAX_ANSWER_TOKENS = 800;

type StreamableChat = {
  stream(
    messages: BaseMessage[],
    options?: { timeout?: number; signal?: AbortSignal },
  ): Promise<AsyncIterable<AIMessageChunk>>;
};

type AnswerAttempt = {
  provider: AiProvider;
  model: string;
  chat: StreamableChat;
};

export type StreamedAnswer = {
  text: string;
  isNotFound: boolean;
  aiRunId: string | null;
};

type StreamAnswerParams = {
  messages: BaseMessage[];
  subject: AiRunSubject;
  onToken: (text: string) => void;
};

function buildAttempts(): AnswerAttempt[] {
  const attempts: AnswerAttempt[] = [
    {
      provider: AiProvider.GEMINI,
      model: env.GEMINI_CHAT_MODEL,
      chat: getReasoningModel({ maxOutputTokens: MAX_ANSWER_TOKENS }),
    },
  ];

  const groqModel = getGroqFallbackModel({ maxOutputTokens: MAX_ANSWER_TOKENS });
  if (groqModel) {
    attempts.push({ provider: AiProvider.GROQ, model: env.GROQ_MODEL, chat: groqModel });
  }

  return attempts;
}

export async function streamAnswerText({
  messages,
  subject,
  onToken,
}: StreamAnswerParams): Promise<StreamedAnswer> {
  let lastError: unknown;

  for (const attempt of buildAttempts()) {
    const descriptor = {
      ...subject,
      kind: AiRunKind.QA,
      provider: attempt.provider,
      model: attempt.model,
      promptVersion: PROMPT_VERSION,
    };
    const startedAt = Date.now();
    let text = "";
    let hasDecided = false;
    let isNotFound = false;
    let streamedAnything = false;
    let aggregate: AIMessageChunk | undefined;

    const firstTokenDeadline = new AbortController();
    const firstTokenTimer = setTimeout(
      () => firstTokenDeadline.abort(),
      ASK_FIRST_TOKEN_TIMEOUT_MS,
    );

    try {
      const stream = await attempt.chat.stream(messages, {
        timeout: AI_CALL_TIMEOUT_MS,
        signal: firstTokenDeadline.signal,
      });

      for await (const chunk of stream) {
        clearTimeout(firstTokenTimer);
        aggregate = aggregate ? aggregate.concat(chunk) : chunk;
        const piece = chunk.text;
        if (!piece) continue;

        text += piece;
        if (isNotFound) continue;

        if (!hasDecided) {
          const leading = text.trimStart();
          const couldBeMarker = NOT_FOUND_MARKER.startsWith(leading);
          if (couldBeMarker && leading.length < NOT_FOUND_MARKER.length) continue;

          hasDecided = true;
          if (leading.startsWith(NOT_FOUND_MARKER)) {
            isNotFound = true;
            continue;
          }

          streamedAnything = true;
          onToken(text);
          continue;
        }

        streamedAnything = true;
        onToken(piece);
      }

      if (!hasDecided && text.trim() !== "" && !NOT_FOUND_MARKER.startsWith(text.trim())) {
        streamedAnything = true;
        onToken(text);
      }
      if (!hasDecided && text.trim() === NOT_FOUND_MARKER) isNotFound = true;

      if (text.trim() === "") throw new Error("The model returned an empty answer");

      const aiRunId = await recordAiRun(descriptor, {
        status: AiRunStatus.OK,
        latencyMs: Date.now() - startedAt,
        usage: aggregate ? usageFromMessage(aggregate) : undefined,
      });

      return { text: text.trim(), isNotFound, aiRunId };
    } catch (error) {
      await recordAiRun(descriptor, {
        status: AiRunStatus.ERROR,
        latencyMs: Date.now() - startedAt,
        errorCode: error instanceof Error ? error.name : "UnknownError",
      });
      logger.warn(
        { err: error, event: "ai.answer_provider_failed", provider: attempt.provider },
        "Answer attempt failed",
      );

      if (streamedAnything) throw new ProviderError();
      lastError = error;
    } finally {
      clearTimeout(firstTokenTimer);
    }
  }

  logger.error({ err: lastError, event: "ai.answer_failed" }, "Answer failed on every provider");
  throw new ProviderError();
}
