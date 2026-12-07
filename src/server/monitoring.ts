import "server-only";

import * as Sentry from "@sentry/nextjs";

type ErrorContext = {
  correlationId?: string;
  userId?: string;
  source: string;
};

export function reportError(error: unknown, { correlationId, userId, source }: ErrorContext): void {
  Sentry.captureException(error, {
    tags: { source, ...(correlationId ? { correlationId } : {}) },
    ...(userId ? { user: { id: userId } } : {}),
  });
}
