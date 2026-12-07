import "server-only";

import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

import { AppError, RateLimitError, ValidationError, type ErrorCode } from "@/server/errors";
import { createCorrelationId, createLogger } from "@/server/logger";
import { reportError } from "@/server/monitoring";

type ErrorBody = {
  error: {
    code: ErrorCode;
    message: string;
    issues?: Array<{ path: string; message: string }>;
    correlationId?: string;
  };
};

export function toErrorPayload(error: unknown): { status: number; error: ErrorBody["error"] } {
  if (error instanceof AppError) {
    return {
      status: error.httpStatus,
      error: { code: error.code, message: error.userMessage },
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 400,
      error: {
        code: "VALIDATION_ERROR",
        message: "The submitted data is invalid.",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
  }

  const correlationId = createCorrelationId();
  createLogger({ module: "route-handler", correlationId }).error(
    { err: error },
    "Unhandled route error",
  );
  reportError(error, { correlationId, source: "route" });

  return {
    status: 500,
    error: {
      code: "INTERNAL",
      message: "Something went wrong. Please try again.",
      correlationId,
    },
  };
}

function errorResponse(error: unknown): NextResponse<ErrorBody> {
  const { status, error: body } = toErrorPayload(error);
  const headers =
    error instanceof RateLimitError && error.retryAfterSeconds
      ? { "Retry-After": String(error.retryAfterSeconds) }
      : undefined;
  return NextResponse.json({ error: body }, { status, headers });
}

export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export async function parseJsonBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new ValidationError("The request body must be valid JSON.");
  }

  return schema.parse(body);
}
