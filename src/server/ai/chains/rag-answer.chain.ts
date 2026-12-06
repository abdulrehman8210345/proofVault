import "server-only";

import { HumanMessage, SystemMessage, type BaseMessage } from "@langchain/core/messages";
import type { AIMessageChunk } from "@langchain/core/messages";

import { env } from "@/env";
import {
  AiProvider,
  AiRunKind,
  AiRunStatus,
  type AskGrounding,
} from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS, ASK_FIRST_TOKEN_TIMEOUT_MS } from "@/lib/constants";
import type { AskScope } from "@/lib/validators/ask.schema";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";
import { hybridSearch } from "@/server/modules/search/search.service";

import { recordAiRun, usageFromMessage, type AiRunSubject } from "../ai-runs";
import { KIND_LABELS } from "../chunking/chunk-header";
import { assignMarkers, resolveCitations, type AnswerCitation } from "../citations";
import { NOT_FOUND_ANSWER } from "../guardrails/disclaimers";
import { getGroqFallbackModel, getReasoningModel } from "../models";
import {
  buildAnswerSystemPrompt,
  buildQuestionMessage,
  formatContext,
  NOT_FOUND_MARKER,
  PROMPT_VERSION,
} from "../prompts/answer-with-citations.prompt";

const logger = createLogger({ module: "rag-answer-chain" });

const SOURCE_COUNT = 8;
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

type GeneratedAnswer = {
  text: string;
  isNotFound: boolean;
  aiRunId: string | null;
};

export type AskStreamEvent =
  | { type: "status"; message: string }
  | { type: "token"; text: string }
  | { type: "citations"; citations: AnswerCitation[] }
  | { type: "grounding"; grounding: AskGrounding }
  | {
      type: "done";
      answer: string;
      citations: AnswerCitation[];
      grounding: AskGrounding;
      aiRunId: string | null;
    };

type StreamRagAnswerParams = {
  userId: string;
  question: string;
  scope: AskScope;
  subject: AiRunSubject;
};

function filtersFor(scope: AskScope) {
  if (scope.type === "ITEM") return { itemId: scope.id };
  if (scope.type === "CASE") return { caseId: scope.id };
  return {};
}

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

async function* generateAnswer(
  messages: BaseMessage[],
  subject: AiRunSubject,
): AsyncGenerator<AskStreamEvent, GeneratedAnswer> {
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
          yield { type: "token", text };
          continue;
        }

        streamedAnything = true;
        yield { type: "token", text: piece };
      }

      if (!hasDecided && text.trim() !== "" && !NOT_FOUND_MARKER.startsWith(text.trim())) {
        streamedAnything = true;
        yield { type: "token", text };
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

function* notFoundEvents(aiRunId: string | null): Generator<AskStreamEvent> {
  yield { type: "citations", citations: [] };
  yield { type: "grounding", grounding: "NOT_FOUND" };
  yield {
    type: "done",
    answer: NOT_FOUND_ANSWER,
    citations: [],
    grounding: "NOT_FOUND",
    aiRunId,
  };
}

export async function* streamRagAnswer({
  userId,
  question,
  scope,
  subject,
}: StreamRagAnswerParams): AsyncGenerator<AskStreamEvent> {
  yield { type: "status", message: "Searching your documents…" };

  const hits = await hybridSearch({
    userId,
    query: question,
    filters: filtersFor(scope),
    k: SOURCE_COUNT,
    subject,
  });

  if (hits.length === 0) {
    yield* notFoundEvents(null);
    return;
  }

  yield { type: "status", message: "Reading the best matches…" };

  const sources = assignMarkers(hits);
  const context = formatContext(
    sources.map(({ marker, hit }) => ({
      marker,
      label: KIND_LABELS[hit.kind],
      pageNumber: hit.pageNumber,
      content: hit.content,
    })),
  );
  const today = new Date().toISOString().slice(0, 10);

  const generated = yield* generateAnswer(
    [
      new SystemMessage(buildAnswerSystemPrompt(today)),
      new HumanMessage(buildQuestionMessage(question, context)),
    ],
    subject,
  );

  if (generated.isNotFound) {
    yield* notFoundEvents(generated.aiRunId);
    return;
  }

  const { answer, citations } = resolveCitations(generated.text, sources);
  const grounding: AskGrounding = citations.length > 0 ? "GROUNDED" : "PARTIAL";

  yield { type: "citations", citations };
  yield { type: "grounding", grounding };
  yield { type: "done", answer, citations, grounding, aiRunId: generated.aiRunId };
}
