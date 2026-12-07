"use client";

import { ArrowUp, Square } from "lucide-react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION_CHARACTERS } from "@/lib/validators/ask.schema";

type AskComposerProps = {
  streaming: boolean;
  disabled?: boolean;
  initialValue?: string;
  onSend: (question: string) => void;
  onStop: () => void;
};

export function AskComposer({ streaming, disabled = false, initialValue = "", onSend, onStop }: AskComposerProps) {
  const [value, setValue] = useState(initialValue);
  const input = useRef<HTMLTextAreaElement>(null);
  const trimmed = value.trim();
  const canSend = trimmed.length > 0 && !streaming && !disabled;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!canSend) return;
    onSend(trimmed);
    setValue("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex items-end gap-2 rounded-2xl border border-teal/20 bg-card p-2 shadow-soft focus-within:border-teal/50">
        <Textarea
          ref={input}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={MAX_QUESTION_CHARACTERS}
          placeholder="Ask about your warranties, returns or lease"
          aria-label="Your question"
          className="max-h-40 min-h-10 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        {streaming ? (
          <Button type="button" size="icon" className="size-10 shrink-0 rounded-full" onClick={onStop} aria-label="Stop answering">
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button type="submit" size="icon" className="size-10 shrink-0 rounded-full" disabled={!canSend} aria-label="Send question">
            <ArrowUp />
          </Button>
        )}
      </div>
      <p className="flex justify-between gap-3 px-1 text-xs text-muted-foreground">
        <span>Answers come from your documents and can be wrong. This is not legal advice.</span>
        {value.length > MAX_QUESTION_CHARACTERS * 0.8 ? (
          <span>
            {value.length}/{MAX_QUESTION_CHARACTERS}
          </span>
        ) : null}
      </p>
    </form>
  );
}
