import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  AskRole,
  AskScopeType,
  UsageMetric,
  type AskGrounding,
} from "@/generated/prisma/enums";
import type { AskScope } from "@/lib/validators/ask.schema";
import { streamRagAnswer, type AskStreamEvent } from "@/server/ai/chains/rag-answer.chain";
import type { AnswerCitation } from "@/server/ai/citations";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { NotFoundError, QuotaError } from "@/server/errors";
import { createLogger } from "@/server/logger";
import { getAiQuestionLimit } from "@/server/modules/billing/billing.entitlements";
import {
  caseBelongsToUser,
  itemBelongsToUser,
} from "@/server/modules/documents/documents.repository";

import {
  createMessage,
  createSession,
  findSessionForUser,
  findSessionWithMessages,
  touchSession,
} from "./ask.repository";

const logger = createLogger({ module: "ask-service" });

const SESSION_TITLE_MAX_CHARACTERS = 60;
const SESSION_SUBJECT_TYPE = "ask_session";

export type AskServiceEvent =
  | Exclude<AskStreamEvent, { type: "done" }>
  | {
      type: "done";
      sessionId: string;
      messageId: string;
      answer: string;
      citations: AnswerCitation[];
      grounding: AskGrounding;
    };

export type AnswerRun = {
  sessionId: string;
  events: () => AsyncGenerator<AskServiceEvent>;
};

type StartAnswerParams = {
  userId: string;
  question: string;
  sessionId?: string;
  scope?: AskScope;
};

function currentQuotaPeriodKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildTitle(question: string): string {
  const singleLine = question.replace(/\s+/g, " ").trim();
  return singleLine.length > SESSION_TITLE_MAX_CHARACTERS
    ? `${singleLine.slice(0, SESSION_TITLE_MAX_CHARACTERS - 1)}…`
    : singleLine;
}

function scopeFromSession(session: { scopeType: AskScopeType; scopeId: string | null }): AskScope {
  if (session.scopeType === AskScopeType.ITEM && session.scopeId) {
    return { type: "ITEM", id: session.scopeId };
  }
  if (session.scopeType === AskScopeType.CASE && session.scopeId) {
    return { type: "CASE", id: session.scopeId };
  }
  return { type: "ALL" };
}

async function assertScopeBelongsToUser(userId: string, scope: AskScope): Promise<void> {
  if (scope.type === "ITEM" && !(await itemBelongsToUser(userId, scope.id))) {
    throw new NotFoundError();
  }
  if (scope.type === "CASE" && !(await caseBelongsToUser(userId, scope.id))) {
    throw new NotFoundError();
  }
}

export async function startSession(userId: string, question: string, scope: AskScope) {
  await assertScopeBelongsToUser(userId, scope);

  return createSession({
    userId,
    title: buildTitle(question),
    scopeType: AskScopeType[scope.type],
    scopeId: scope.type === "ALL" ? null : scope.id,
  });
}

export async function getSession(userId: string, sessionId: string) {
  const session = await findSessionWithMessages(userId, sessionId);
  if (!session) throw new NotFoundError();

  return session;
}

export async function startAnswer({
  userId,
  question,
  sessionId,
  scope = { type: "ALL" },
}: StartAnswerParams): Promise<AnswerRun> {
  const existing = sessionId ? await findSessionForUser(userId, sessionId) : null;
  if (sessionId && !existing) throw new NotFoundError();

  const effectiveScope = existing ? scopeFromSession(existing) : scope;
  if (!existing) await assertScopeBelongsToUser(userId, effectiveScope);

  const periodKey = currentQuotaPeriodKey();
  const quota = await consumeQuota({
    userId,
    metric: UsageMetric.AI_QUESTIONS,
    periodKey,
    limit: await getAiQuestionLimit(userId),
  });
  if (!quota.allowed) throw new QuotaError("You have reached today's question limit.");

  const refund = () => refundQuota({ userId, metric: UsageMetric.AI_QUESTIONS, periodKey });

  let session: { id: string };
  try {
    session = existing ?? (await startSession(userId, question, effectiveScope));
    await createMessage({ sessionId: session.id, role: AskRole.USER, content: question });
  } catch (error) {
    await refund();
    throw error;
  }

  const activeSessionId = session.id;

  async function* events(): AsyncGenerator<AskServiceEvent> {
    try {
      for await (const event of streamRagAnswer({
        userId,
        question,
        scope: effectiveScope,
        subject: { userId, subjectType: SESSION_SUBJECT_TYPE, subjectId: activeSessionId },
      })) {
        if (event.type !== "done") {
          yield event;
          continue;
        }

        const message = await createMessage({
          sessionId: activeSessionId,
          role: AskRole.ASSISTANT,
          content: event.answer,
          citations: event.citations as unknown as Prisma.InputJsonValue,
          grounding: event.grounding,
          aiRunId: event.aiRunId,
        });
        await touchSession(activeSessionId);

        yield {
          type: "done",
          sessionId: activeSessionId,
          messageId: message.id,
          answer: event.answer,
          citations: event.citations,
          grounding: event.grounding,
        };
      }
    } catch (error) {
      await refund();
      logger.warn({ err: error, event: "ask.answer_failed" }, "Ask answer failed, quota refunded");
      throw error;
    }
  }

  return { sessionId: activeSessionId, events };
}
