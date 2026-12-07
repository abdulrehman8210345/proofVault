"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, MessageCircleQuestion } from "lucide-react";
import { useState } from "react";

import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api/client";
import { MAX_CLARIFICATION_ANSWER_CHARACTERS } from "@/lib/constants";
import { queryKeys } from "@/lib/query/query-keys";

export function ClarifyCard({ claimId, question }: { claimId: string; question: string }) {
  const queryClient = useQueryClient();
  const [answer, setAnswer] = useState("");

  const submit = useMutation({
    mutationFn: () => apiFetch(`/api/claims/${claimId}/clarify`, { method: "POST", body: { answer: answer.trim() } }),
    onSuccess: () => {
      setAnswer("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.claims.detail(claimId) });
    },
  });

  return (
    <Panel className="space-y-4 border-amber-300/60 bg-amber-50/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
          <MessageCircleQuestion className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold">One question before we continue</h2>
          <p className="text-sm break-words">{question}</p>
        </div>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (answer.trim()) submit.mutate();
        }}
        className="space-y-3"
      >
        <Textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          rows={3}
          maxLength={MAX_CLARIFICATION_ANSWER_CHARACTERS}
          aria-label="Your answer"
          placeholder="Type your answer"
        />
        <div className="flex justify-end">
          <Button type="submit" className="h-10 rounded-full px-5" disabled={submit.isPending || !answer.trim()}>
            {submit.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
            Send answer
          </Button>
        </div>
      </form>
    </Panel>
  );
}
