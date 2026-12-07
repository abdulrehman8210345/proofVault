"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, MessageSquarePlus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";
import { MAX_SESSION_TITLE_CHARACTERS } from "@/lib/validators/ask.schema";
import { cn } from "@/lib/utils";

import type { AskSessionList, AskSessionSummary } from "./ask-types";

type SessionListProps = {
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDeleted: (id: string) => void;
};

function RenameDialog({ session, onClose }: { session: AskSessionSummary | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(session?.title ?? "");
  const rename = useMutation({
    mutationFn: () => apiFetch(`/api/ask/sessions/${session?.id}`, { method: "PATCH", body: { title: title.trim() } }),
    meta: { successMessage: "Conversation renamed." },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ask.all });
      onClose();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !rename.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) rename.mutate();
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>Rename conversation</DialogTitle>
            <DialogDescription>Give it a name you will recognise later.</DialogDescription>
          </DialogHeader>
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_SESSION_TITLE_CHARACTERS}
            aria-label="Conversation name"
            autoFocus
          />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-10 rounded-full px-5" onClick={onClose} disabled={rename.isPending}>
              Cancel
            </Button>
            <Button type="submit" className="h-10 rounded-full px-5" disabled={rename.isPending || !title.trim()}>
              {rename.isPending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SessionList({ activeId, onSelect, onNew, onDeleted }: SessionListProps) {
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState<AskSessionSummary | null>(null);
  const [deleting, setDeleting] = useState<AskSessionSummary | null>(null);

  const query = useQuery({
    queryKey: queryKeys.ask.sessions(),
    queryFn: ({ signal }) => apiFetch<AskSessionList>("/api/ask/sessions", { query: { limit: 100 }, signal }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/ask/sessions/${id}`, { method: "DELETE" }),
    meta: { successMessage: "Conversation deleted." },
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ask.sessions() });
      queryClient.removeQueries({ queryKey: queryKeys.ask.session(id) });
      onDeleted(id);
    },
  });

  return (
    <div className="flex h-full flex-col gap-3">
      <Button className="h-10 w-full rounded-full" onClick={onNew}>
        <MessageSquarePlus aria-hidden />
        New conversation
      </Button>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {query.isPending ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading conversations">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} title="Could not load conversations" onRetry={() => void query.refetch()} />
        ) : query.data.sessions.length === 0 ? (
          <p className="px-2 py-4 text-sm text-muted-foreground">No conversations yet. Ask a question and it will be saved here.</p>
        ) : (
          <ul className="space-y-1">
            {query.data.sessions.map((session) => (
              <li key={session.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelect(session.id)}
                  aria-current={session.id === activeId ? "true" : undefined}
                  className={cn(
                    "w-full truncate rounded-xl px-3 py-2 pr-10 text-left text-sm transition-colors hover:bg-lime/30",
                    session.id === activeId && "bg-lime/50 font-medium text-teal",
                  )}
                >
                  {session.title}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1/2 right-1 -translate-y-1/2"
                      aria-label={`Actions for ${session.title}`}
                    >
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setRenaming(session)}>
                      <Pencil aria-hidden />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(session)}>
                      <Trash2 aria-hidden />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </div>

      {renaming ? <RenameDialog key={renaming.id} session={renaming} onClose={() => setRenaming(null)} /> : null}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this conversation?"
        description={`"${deleting?.title ?? ""}" and its answers will be permanently deleted.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => (deleting ? remove.mutateAsync(deleting.id) : undefined)}
      />
    </div>
  );
}
