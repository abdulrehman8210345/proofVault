"use client";

import { useCallback, useRef, useState } from "react";

import { ApiError, type ApiErrorCode } from "@/lib/api/api-error";
import { toApiError } from "@/lib/api/client";
import type { AskScope } from "@/lib/validators/ask.schema";

import type { AskCitation, AskGroundingValue, AskStreamEventPayload } from "./ask-types";

export type PendingAnswer = {
  question: string;
  text: string;
  status: string | null;
  citations: AskCitation[];
  grounding: AskGroundingValue | null;
  error: ApiError | null;
};

export type AskDone = {
  sessionId: string;
  messageId: string;
  question: string;
  answer: string;
  citations: AskCitation[];
  grounding: AskGroundingValue;
};

type SendParams = { question: string; scope: AskScope; sessionId?: string };

type UseAskStreamOptions = {
  onDone: (result: AskDone) => void;
  onSettled: (sessionId: string | null) => void;
};

const INITIAL_STATUS = "Searching your documents";

export function useAskStream({ onDone, onSettled }: UseAskStreamOptions) {
  const [pending, setPending] = useState<PendingAnswer | null>(null);
  const controller = useRef<AbortController | null>(null);

  const stop = useCallback(() => controller.current?.abort(), []);

  const send = useCallback(
    async ({ question, scope, sessionId }: SendParams) => {
      const abort = new AbortController();
      controller.current = abort;
      let activeSessionId = sessionId ?? null;
      let finished = false;

      setPending({ question, text: "", status: INITIAL_STATUS, citations: [], grounding: null, error: null });

      function patch(update: Partial<PendingAnswer>) {
        setPending((current) => (current ? { ...current, ...update } : current));
      }

      function handle(event: AskStreamEventPayload) {
        if (event.type === "status") patch({ status: event.message });
        else if (event.type === "token") {
          setPending((current) => (current ? { ...current, text: current.text + event.text, status: null } : current));
        } else if (event.type === "citations") patch({ citations: event.citations });
        else if (event.type === "grounding") patch({ grounding: event.grounding });
        else if (event.type === "done") {
          finished = true;
          activeSessionId = event.sessionId;
          onDone({
            sessionId: event.sessionId,
            messageId: event.messageId,
            question,
            answer: event.answer,
            citations: event.citations,
            grounding: event.grounding,
          });
          setPending(null);
        } else if (event.type === "error") {
          finished = true;
          patch({
            status: null,
            error: new ApiError(event.error.code as ApiErrorCode, 500, event.error.message, {
              correlationId: event.error.correlationId,
            }),
          });
        }
      }

      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          signal: abort.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, scope, sessionId }),
        });

        if (!response.ok) throw await toApiError(response);
        activeSessionId = response.headers.get("X-Session-Id") ?? activeSessionId;
        if (!response.body) throw new ApiError("INTERNAL", 500, "The answer could not be streamed.");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.trim()) handle(JSON.parse(line) as AskStreamEventPayload);
          }
        }

        if (!finished) {
          patch({ status: null, error: new ApiError("NETWORK", 0, "The connection closed before the answer finished.") });
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          setPending(null);
        } else if (error instanceof ApiError) {
          patch({ status: null, error });
        } else {
          patch({ status: null, error: new ApiError("NETWORK", 0, "Could not reach the server. Check your connection.") });
        }
      } finally {
        controller.current = null;
        onSettled(activeSessionId);
      }
    },
    [onDone, onSettled],
  );

  const dismissError = useCallback(() => setPending(null), []);

  return { pending, send, stop, dismissError, streaming: pending !== null && pending.error === null };
}
