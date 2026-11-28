import "server-only";

import { randomUUID } from "node:crypto";
import pino from "pino";

import { env } from "@/env";

const isDevelopment = env.NODE_ENV === "development";

const rootLogger = pino({
  level: env.LOG_LEVEL,
  redact: ["password", "token", "secret", "*.password", "*.token", "*.secret"],
  transport: isDevelopment
    ? { target: "pino-pretty", options: { colorize: true } }
    : undefined,
});

type LoggerContext = {
  module: string;
  userId?: string;
  correlationId?: string;
};

export function createCorrelationId(): string {
  return randomUUID();
}

export function createLogger({ module, userId, correlationId }: LoggerContext) {
  return rootLogger.child({
    module,
    userId,
    correlationId: correlationId ?? createCorrelationId(),
  });
}
