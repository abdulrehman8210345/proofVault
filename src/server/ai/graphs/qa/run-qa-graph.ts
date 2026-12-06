import "server-only";

import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";

import type { AskScope } from "@/lib/validators/ask.schema";
import type { AiRunSubject } from "@/server/ai/ai-runs";
import type { AskStreamEvent } from "@/server/ai/ask-events";
import { ProviderError } from "@/server/errors";

import { getQaGraph } from "./qa.graph";
import type { HistoryMessage } from "./qa.state";

const GRAPH_RECURSION_LIMIT = 25;

type StreamAnswerParams = {
  userId: string;
  question: string;
  scope: AskScope;
  history: HistoryMessage[];
  subject: AiRunSubject;
};

export async function* streamAgenticAnswer({
  userId,
  question,
  scope,
  history,
  subject,
}: StreamAnswerParams): AsyncGenerator<AskStreamEvent> {
  let finished = false;

  try {
    const stream = await getQaGraph().stream(
      { userId, question, scope, history, subject },
      {
        streamMode: "custom",
        recursionLimit: GRAPH_RECURSION_LIMIT,
        runName: "ask-qa",
        tags: ["ask"],
        metadata: { sessionId: subject.subjectId },
      },
    );

    for await (const chunk of stream) {
      const event = chunk as AskStreamEvent;
      if (event.type === "done") finished = true;
      yield event;
    }
  } finally {
    await awaitAllCallbacks();
  }

  if (!finished) throw new ProviderError();
}
