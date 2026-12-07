export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "VALIDATION_ERROR"
  | "QUOTA_EXCEEDED"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "CONFLICT"
  | "PROVIDER_ERROR"
  | "INTEGRITY_ERROR"
  | "INTERNAL"
  | "NETWORK";

export type ApiErrorIssue = { path: string; message: string };

type ApiErrorDetails = {
  issues?: ApiErrorIssue[];
  correlationId?: string;
  retryAfterSeconds?: number;
};

export class ApiError extends Error {
  readonly issues: ApiErrorIssue[];
  readonly correlationId?: string;
  readonly retryAfterSeconds?: number;

  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
    message: string,
    { issues = [], correlationId, retryAfterSeconds }: ApiErrorDetails = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.issues = issues;
    this.correlationId = correlationId;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  fieldMessage(path: string): string | undefined {
    return this.issues.find((issue) => issue.path === path)?.message;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === "RATE_LIMITED" && error.retryAfterSeconds) {
      return `Too many requests. Try again in ${error.retryAfterSeconds} seconds.`;
    }
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
