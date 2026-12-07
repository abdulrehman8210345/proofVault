"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";

export function useDeleteDocument(onDeleted?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) => apiFetch(`/api/documents/${documentId}`, { method: "DELETE" }),
    meta: { successMessage: "Document deleted." },
    onSuccess: (_data, documentId) => {
      queryClient.removeQueries({ queryKey: queryKeys.documents.detail(documentId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
      onDeleted?.();
    },
  });
}

export function useRetryDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) =>
      apiFetch(`/api/documents/${documentId}/retry`, { method: "POST" }),
    meta: { successMessage: "Reading started again." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.documents.all });
    },
  });
}

export function downloadHref(documentId: string): string {
  return `/api/documents/${documentId}/download`;
}
