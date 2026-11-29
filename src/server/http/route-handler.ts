import "server-only";

import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

import { AppError, ValidationError, type ErrorCode } from "@/server/errors";
import { createCorrelationId, createLogger } from "@/server/logger";

type ErrorBody = {
  error: {
    code: ErrorCode;
    message: string;
    issues?: Array<{ path: string; message: string }>;
    correlationId?: string;
  };
};

function errorResponse(error: unknown): NextResponse<ErrorBody> {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.userMessage } },
      { status: error.httpStatus },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "The submitted data is invalid.",
          issues: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 400 },
    );
  }

  const correlationId = createCorrelationId();
  createLogger({ module: "route-handler", correlationId }).error(
    { err: error },
    "Unhandled route error",
  );

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL",
        message: "Something went wrong. Please try again.",
        correlationId,
      },
    },
    { status: 500 },
  );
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
