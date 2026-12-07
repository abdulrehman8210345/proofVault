import { ApiError, type ApiErrorCode, type ApiErrorIssue } from "./api-error";

type QueryValue = string | number | boolean | undefined | null;

export type ApiRequest = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
};

type ErrorBody = {
  error?: {
    code?: ApiErrorCode;
    message?: string;
    issues?: ApiErrorIssue[];
    correlationId?: string;
  };
};

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

function buildUrl(path: string, query?: ApiRequest["query"]): string {
  if (!query) return path;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }

  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

async function readErrorBody(response: Response): Promise<ErrorBody> {
  try {
    return (await response.json()) as ErrorBody;
  } catch {
    return {};
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  const { error } = await readErrorBody(response);
  const retryAfter = Number(response.headers.get("Retry-After"));

  return new ApiError(error?.code ?? "INTERNAL", response.status, error?.message ?? GENERIC_MESSAGE, {
    issues: error?.issues,
    correlationId: error?.correlationId,
    retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
  });
}

export async function apiFetch<T>(
  path: string,
  { method = "GET", body, query, signal }: ApiRequest = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(buildUrl(path, query), {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("NETWORK", 0, "Could not reach the server. Check your connection.");
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}
