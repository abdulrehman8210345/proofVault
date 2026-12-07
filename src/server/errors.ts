import "server-only";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "VALIDATION_ERROR"
  | "QUOTA_EXCEEDED"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "CONFLICT"
  | "PROVIDER_ERROR"
  | "INTEGRITY_ERROR"
  | "INTERNAL";

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly httpStatus: number,
    readonly userMessage: string,
  ) {
    super(userMessage);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(userMessage = "The submitted data is invalid.") {
    super("VALIDATION_ERROR", 400, userMessage);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(userMessage = "Please sign in to continue.") {
    super("UNAUTHENTICATED", 401, userMessage);
  }
}

export class ForbiddenError extends AppError {
  constructor(userMessage = "You do not have access to this resource.") {
    super("FORBIDDEN", 403, userMessage);
  }
}

export class NotFoundError extends AppError {
  constructor(userMessage = "We could not find what you were looking for.") {
    super("NOT_FOUND", 404, userMessage);
  }
}

export class ConflictError extends AppError {
  constructor(userMessage = "This action conflicts with the current state.") {
    super("CONFLICT", 409, userMessage);
  }
}

export class QuotaError extends AppError {
  constructor(userMessage = "You have reached your plan limit.") {
    super("QUOTA_EXCEEDED", 402, userMessage);
  }
}

export class RateLimitError extends AppError {
  constructor(
    userMessage = "Too many requests. Please slow down.",
    readonly retryAfterSeconds?: number,
  ) {
    super("RATE_LIMITED", 429, userMessage);
  }
}

export class ProviderError extends AppError {
  constructor(userMessage = "An external service failed. Please try again.") {
    super("PROVIDER_ERROR", 502, userMessage);
  }
}

export class IntegrityError extends AppError {
  constructor(userMessage = "Integrity check failed.") {
    super("INTEGRITY_ERROR", 409, userMessage);
  }
}
