import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getErrorMessage, isApiError } from "@/lib/api/api-error";
import { SIGN_IN_PATH } from "@/lib/constants";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { silent?: boolean; successMessage?: string };
  }
}

const STALE_TIME_MS = 30_000;
const MAX_RETRIES = 2;

function redirectIfSignedOut(error: unknown): boolean {
  if (isApiError(error) && error.code === "UNAUTHENTICATED") {
    window.location.assign(SIGN_IN_PATH);
    return true;
  }
  return false;
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < MAX_RETRIES;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        redirectIfSignedOut(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (redirectIfSignedOut(error) || mutation.meta?.silent) return;
        if (isApiError(error) && error.code === "QUOTA_EXCEEDED") {
          toast.error(getErrorMessage(error), {
            action: { label: "View plans", onClick: () => window.location.replace("/billing") },
          });
          return;
        }
        toast.error(getErrorMessage(error));
      },
      onSuccess: (_data, _variables, _context, mutation) => {
        if (mutation.meta?.successMessage) toast.success(mutation.meta.successMessage);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function refetchWhile<TData>(isActive: (data: TData | undefined) => boolean, intervalMs: number) {
  return (query: { state: { data: TData | undefined } }) =>
    isActive(query.state.data) ? intervalMs : false;
}
