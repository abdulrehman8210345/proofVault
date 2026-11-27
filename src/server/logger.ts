import "server-only";

import { randomUUID } from "node:crypto";
import pino from "pino";

import { env } from "@/env";

const isDevelopment = env.NODE_ENV === "development";

const rootLogger = pino({
  level: env.LOG_LEVEL,
  // Safety net: never print these fields even if someone logs them by mistake.
  redact: ["password", "token", "secret", "*.password", "*.token", "*.secret"],
  // Pretty output in development, plain JSON in production.
  transport: isDevelopment
    ? { target: "pino-pretty", options: { colorize: true } }
    : undefined,
});

type LoggerContext = {
  module: string;
  userId?: string; // the id only, never the email address
  correlationId?: string;
};

export function createCorrelationId(): string {
  return randomUUID();
}

/** Child logger: every line it writes carries the same context fields. */
export function createLogger({ module, userId, correlationId }: LoggerContext) {
  return rootLogger.child({
    module,
    userId,
    correlationId: correlationId ?? createCorrelationId(),
  });
}
