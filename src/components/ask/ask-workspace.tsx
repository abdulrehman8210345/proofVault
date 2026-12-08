"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FolderOpen, History, Maximize2, MessageSquarePlus, MessagesSquare, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import type { ItemListPage } from "@/components/items/item-types";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/api-error";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/query-keys";
import type { AskScope } from "@/lib/validators/ask.schema";

import { AskComposer } from "./ask-composer";
import type { AskMessage, AskSessionDetail } from "./ask-types";
import { ChatMessages } from "./chat-messages";
import { SessionList } from "./session-list";
import { useAskStream, type AskDone } from "./use-ask-stream";

const ALL_SCOPE = "ALL";
const SUGGESTIONS = [
  "Is my most recent purchase still under warranty?",
  "Which return windows close in the next month?",
  "What does my lease say about the security deposit?",
];

const ITEM_SUGGESTIONS = [
  "Is this still under warranty?",
  "When does the return window close?",
  "What is the serial number?",
];

function scopeToValue(scope: AskScope): string {
  return scope.type === "ALL" ? ALL_SCOPE : `${scope.type}:${scope.id}`;
}

function valueToScope(value: string): AskScope {
  const [type, id] = value.split(":");
  return type === "ITEM" && id ? { type: "ITEM", id } : { type: "ALL" };
}

function ScopeSelect({
  scope,
  locked,
  onChange,
}: {
  scope: AskScope;
  locked: boolean;
  onChange: (scope: AskScope) => void;
}) {
  const items = useQuery({
    queryKey: queryKeys.items.list({ picker: true }),
    queryFn: ({ signal }) => apiFetch<ItemListPage>("/api/items", { query: { limit: 100 }, signal }),
  });
  const value = scopeToValue(scope);
  const known = items.data?.items.some((item) => `ITEM:${item.id}` === value) ?? false;

  return (
    <Select value={value} disabled={locked} onValueChange={(next) => onChange(valueToScope(next))}>
      <SelectTrigger className="h-9 w-full max-w-64 rounded-full" aria-label="What to ask about">
        <FolderOpen className="size-4" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_SCOPE}>All my documents</SelectItem>
        {scope.type === "ITEM" && !known ? <SelectItem value={value}>Selected item</SelectItem> : null}
        {scope.type === "CASE" ? <SelectItem value={value}>Selected case</SelectItem> : null}
        {items.data?.items.map((item) => (
          <SelectItem key={item.id} value={`ITEM:${item.id}`}>
            {item.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export type AskWorkspaceProps = {
  variant: "page" | "panel";
  sessionId: string | null;
  onSessionChange: (id: string | null) => void;
  scope: AskScope;
  onScopeChange: (scope: AskScope) => void;
  onExpand?: () => void;
  onClose?: () => void;
};

export function AskWorkspace({
  variant,
  sessionId,
  onSessionChange,
  scope,
  onScopeChange,
  onExpand,
  onClose,
}: AskWorkspaceProps) {
  const queryClient = useQueryClient();
  const [historyOpen, setHistoryOpen] = useState(false);
  const lastQuestion = useRef<string | null>(null);
  const panel = variant === "panel";

  const sessionQuery = useQuery({
    queryKey: queryKeys.ask.session(sessionId ?? "new"),
    queryFn: async ({ signal }) =>
      (await apiFetch<{ session: AskSessionDetail }>(`/api/ask/sessions/${sessionId}`, { signal })).session,
    enabled: sessionId !== null,
  });

  const handleDone = useCallback(
    (result: AskDone) => {
      const now = new Date().toISOString();
      const userMessage: AskMessage = {
        id: `local-user-${result.messageId}`,
        role: "USER",
        content: result.question,
        citations: null,
        grounding: null,
        createdAt: now,
      };
      const assistantMessage: AskMessage = {
        id: result.messageId,
        role: "ASSISTANT",
        content: result.answer,
        citations: result.citations,
        grounding: result.grounding,
        createdAt: now,
      };

      queryClient.setQueryData<AskSessionDetail>(queryKeys.ask.session(result.sessionId), (current) =>
        current
          ? { ...current, messages: [...current.messages, userMessage, assistantMessage] }
          : {
              id: result.sessionId,
              title: result.question.slice(0, 60),
              scopeType: scope.type,
              scopeId: scope.type === "ALL" ? null : scope.id,
              createdAt: now,
              updatedAt: now,
              messages: [userMessage, assistantMessage],
            },
      );
    },
    [queryClient, scope],
  );

  const handleSettled = useCallback(
    (settledId: string | null) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ask.sessions() });
      if (!settledId) return;
      onSessionChange(settledId);
      void queryClient.invalidateQueries({ queryKey: queryKeys.ask.session(settledId) });
    },
    [queryClient, onSessionChange],
  );

  const { pending, send, stop, dismissError, streaming } = useAskStream({
    onDone: handleDone,
    onSettled: handleSettled,
  });

  const session = sessionQuery.data;
  const messages = session?.messages ?? [];
  const activeScope: AskScope = session
    ? session.scopeType === "ITEM" && session.scopeId
      ? { type: "ITEM", id: session.scopeId }
      : session.scopeType === "CASE" && session.scopeId
        ? { type: "CASE", id: session.scopeId }
        : { type: "ALL" }
    : scope;

  function ask(question: string) {
    lastQuestion.current = question;
    void send({ question, scope: activeScope, sessionId: sessionId ?? undefined });
  }

  function retry() {
    const question = lastQuestion.current;
    dismissError();
    if (question) ask(question);
  }

  function startNew() {
    if (streaming) stop();
    dismissError();
    onSessionChange(null);
    onScopeChange({ type: "ALL" });
    setHistoryOpen(false);
  }

  function openSession(id: string) {
    if (streaming) stop();
    dismissError();
    onSessionChange(id);
    setHistoryOpen(false);
  }

  const lastMessage = messages[messages.length - 1];
  const questionAlreadySaved = Boolean(
    pending?.error && lastMessage?.role === "USER" && lastMessage.content === pending.question,
  );
  const visiblePending = pending && questionAlreadySaved ? { ...pending, question: "" } : pending;

  const loadingSession = sessionId !== null && sessionQuery.isPending;
  const sessionMissing = sessionQuery.isError && isApiError(sessionQuery.error) && sessionQuery.error.code === "NOT_FOUND";
  const empty = messages.length === 0 && !pending && !loadingSession;

  const list = (
    <SessionList
      activeId={sessionId}
      onSelect={openSession}
      onNew={startNew}
      onDeleted={(id) => {
        if (id === sessionId) onSessionChange(null);
      }}
    />
  );

  const body = loadingSession ? (
    <div className="space-y-4" aria-busy="true" aria-label="Loading conversation">
      <Skeleton className="ml-auto h-10 w-2/3" />
      <Skeleton className="h-24 w-4/5" />
    </div>
  ) : sessionMissing ? (
    <ErrorState title="Conversation not found" error={sessionQuery.error} onRetry={startNew} />
  ) : sessionQuery.isError ? (
    <ErrorState error={sessionQuery.error} onRetry={() => void sessionQuery.refetch()} />
  ) : empty ? (
    <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-5 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-teal/10 text-teal">
        <MessagesSquare className="size-6" aria-hidden />
      </span>
      <div className="space-y-1">
        <h2 className="font-heading text-xl font-semibold">Ask your vault</h2>
        <p className="text-sm text-muted-foreground">
          Questions are answered from your own documents, with sources you can open.
        </p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        {(activeScope.type === "ITEM" ? ITEM_SUGGESTIONS : SUGGESTIONS).map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => ask(suggestion)}
              className="rounded-full border border-teal/20 bg-card px-4 py-2 text-sm transition-colors hover:bg-lime/30"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  ) : (
    <ChatMessages messages={messages} pending={visiblePending} onRetry={retry} />
  );

  const composer = (
    <AskComposer streaming={streaming} disabled={loadingSession || sessionMissing} onSend={ask} onStop={stop} />
  );

  if (panel) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex items-center gap-1 border-b border-teal/10 px-2 py-2">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full"
            aria-label={historyOpen ? "Back to the chat" : "Conversation history"}
            onClick={() => setHistoryOpen((open) => !open)}
          >
            {historyOpen ? <ArrowLeft /> : <History />}
            {historyOpen ? "Back" : "History"}
          </Button>
          <p className="min-w-0 flex-1 truncate px-1 text-right text-sm text-muted-foreground">
            {historyOpen ? "Conversations" : (session?.title ?? "")}
          </p>
          <Button variant="ghost" size="sm" className="rounded-full" aria-label="New conversation" onClick={startNew}>
            <MessageSquarePlus />
            New
          </Button>
          {onExpand ? (
            <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label="Open full screen" onClick={onExpand}>
              <Maximize2 />
            </Button>
          ) : null}
          {onClose ? (
            <Button variant="ghost" size="icon" aria-label="Close chat" onClick={onClose}>
              <X />
            </Button>
          ) : null}
        </header>

        {historyOpen ? (
          <div className="min-h-0 flex-1 p-3">{list}</div>
        ) : (
          <>
            <div className="border-b border-teal/10 px-3 py-2">
              <ScopeSelect scope={activeScope} locked={sessionId !== null || pending !== null} onChange={onScopeChange} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">{body}</div>
            <div className="border-t border-teal/10 p-3">{composer}</div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="grid h-[calc(100dvh-6rem)] gap-6 md:h-[calc(100dvh-8.5rem)] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <h1 className="sr-only">Ask your vault</h1>
      <aside className="hidden min-h-0 rounded-2xl border border-teal/15 bg-card p-3 shadow-soft lg:block">{list}</aside>

      <section className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-teal/15 bg-card/60 shadow-soft">
        <header className="flex items-center gap-3 border-b border-teal/10 px-4 py-3">
          <Button variant="outline" size="sm" className="rounded-full lg:hidden" onClick={() => setHistoryOpen(true)}>
            <History aria-hidden />
            History
          </Button>
          <ScopeSelect scope={activeScope} locked={sessionId !== null || pending !== null} onChange={onScopeChange} />
          {session ? (
            <p className="hidden min-w-0 flex-1 truncate text-right text-sm text-muted-foreground sm:block">{session.title}</p>
          ) : null}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">{body}</div>
        <div className="border-t border-teal/10 p-3 sm:p-4">{composer}</div>
      </section>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="left" className="w-80 max-w-[90vw] p-4">
          <SheetHeader className="px-0">
            <SheetTitle>Conversations</SheetTitle>
            <SheetDescription>Pick up where you left off.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1">{list}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
