"use client";

import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getErrorMessage, isApiError } from "@/lib/api/api-error";

type ErrorStateProps = {
  error?: unknown;
  title?: string;
  reference?: string;
  onRetry?: () => void;
};

export function ErrorState({ error, title = "We could not load this", reference, onRetry }: ErrorStateProps) {
  const correlationId = reference ?? (isApiError(error) ? error.correlationId : undefined);

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center"
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">{getErrorMessage(error)}</p>
        {correlationId ? (
          <p className="text-xs text-muted-foreground">Reference: {correlationId}</p>
        ) : null}
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
