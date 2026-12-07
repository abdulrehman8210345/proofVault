import "server-only";

import { createSafeActionClient } from "next-safe-action";

import { requireUser } from "@/server/auth/session";
import { AppError, type ErrorCode } from "@/server/errors";
import { createCorrelationId, createLogger } from "@/server/logger";
import { reportError } from "@/server/monitoring";
import { enforceRateLimit } from "@/server/security/rate-limit";

export type ActionServerError = {
  code: ErrorCode;
  message: string;
  correlationId?: string;
};

export const actionClient = createSafeActionClient({
  defaultValidationErrorsShape: "flattened",
  handleServerError(error): ActionServerError {
    if (error instanceof AppError) {
      return { code: error.code, message: error.userMessage };
    }

    const correlationId = createCorrelationId();
    createLogger({ module: "safe-action", correlationId }).error(
      { err: error },
      "Unhandled action error",
    );
    reportError(error, { correlationId, source: "action" });

    return {
      code: "INTERNAL",
      message: "Something went wrong. Please try again.",
      correlationId,
    };
  },
});

export const authActionClient = actionClient.use(async ({ next }) => {
  const user = await requireUser();
  await enforceRateLimit(user.id, "MUTATION");
  return next({ ctx: { user } });
});
