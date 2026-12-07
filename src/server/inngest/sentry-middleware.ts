import "server-only";

import { Middleware } from "inngest";

import { reportError } from "@/server/monitoring";

export class SentryMiddleware extends Middleware.BaseMiddleware {
  readonly id = "sentry";

  onRunError({ error, ctx, isFinalAttempt }: Middleware.OnRunErrorArgs): void {
    if (!isFinalAttempt) return;

    reportError(error, { source: `inngest:${ctx.event.name}` });
  }
}
