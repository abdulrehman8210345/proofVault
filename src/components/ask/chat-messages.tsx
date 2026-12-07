"use client";

import { CircleAlert, LoaderCircle, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";

import { getErrorMessage } from "@/lib/api/api-error";
import { cn } from "@/lib/utils";

import type { AskCitation, AskGroundingValue, AskMessage } from "./ask-types";
import { MessageContent } from "./message-content";
import type { PendingAnswer } from "./use-ask-stream";

function GroundingNote({ grounding }: { grounding: AskGroundingValue | null }) {
  if (grounding === "NOT_FOUND") {
    return (
      <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        Nothing in your vault covers this. Upload the relevant receipt, warranty or lease and ask again.
      </p>
    );
  }
  if (grounding === "PARTIAL") {
    return (
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        Only part of this is covered by your documents. Check the sources before relying on it.
      </p>
    );
  }
  return null;
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-teal px-4 py-2.5 text-sm break-words whitespace-pre-wrap text-primary-foreground">
        {text}
      </p>
    </div>
  );
}

function AssistantBubble({
  text,
  citations,
  grounding,
  streaming = false,
  status,
}: {
  text: string;
  citations: AskCitation[];
  grounding: AskGroundingValue | null;
  streaming?: boolean;
  status?: string | null;
}) {
  return (
    <div className="flex">
      <div
        className={cn(
          "max-w-[92%] rounded-2xl rounded-bl-md border border-teal/15 bg-card px-4 py-3 text-sm shadow-soft",
          streaming && "min-w-40",
        )}
      >
        {text ? <MessageContent text={text} citations={citations} /> : null}
        {status ? (
          <p className="flex items-center gap-2 text-muted-foreground" role="status">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            {status}…
          </p>
        ) : null}
        {streaming ? null : <GroundingNote grounding={grounding} />}
        {streaming && grounding ? <GroundingNote grounding={grounding} /> : null}
      </div>
    </div>
  );
}

type ChatMessagesProps = { messages: AskMessage[]; pending: PendingAnswer | null; onRetry: () => void };

export function ChatMessages({ messages, pending, onRetry }: ChatMessagesProps) {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending?.text, pending?.status, pending?.error]);

  return (
    <div className="space-y-4" aria-live="polite">
      {messages.map((message) =>
        message.role === "USER" ? (
          <UserBubble key={message.id} text={message.content} />
        ) : (
          <AssistantBubble
            key={message.id}
            text={message.content}
            citations={message.citations ?? []}
            grounding={message.grounding}
          />
        ),
      )}

      {pending ? (
        <>
          {pending.question ? <UserBubble text={pending.question} /> : null}
          {pending.error ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm">
              <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
              <span className="min-w-0 flex-1 text-destructive">{getErrorMessage(pending.error)}</span>
              <button type="button" onClick={onRetry} className="font-medium text-teal underline-offset-4 hover:underline">
                Try again
              </button>
            </div>
          ) : (
            <AssistantBubble
              text={pending.text}
              citations={pending.citations}
              grounding={pending.grounding}
              status={pending.status}
              streaming
            />
          )}
        </>
      ) : null}
      <div ref={end} />
    </div>
  );
}
