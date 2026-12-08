"use client";

import { MessageCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";

import { AskWorkspace } from "@/components/ask/ask-workspace";
import type { AskScope } from "@/lib/validators/ask.schema";
import { useUiStore } from "@/stores/ui-store";

const ITEM_PATH = /^\/vault\/([^/]+)$/;
const CASE_PATH = /^\/cases\/([^/]+)$/;

function scopeFromPath(pathname: string): AskScope {
  const itemId = ITEM_PATH.exec(pathname)?.[1];
  if (itemId) return { type: "ITEM", id: itemId };
  const caseId = CASE_PATH.exec(pathname)?.[1];
  return caseId ? { type: "CASE", id: caseId } : { type: "ALL" };
}

export function ChatPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const open = useUiStore((state) => state.chatOpen);
  const setOpen = useUiStore((state) => state.setChatOpen);
  const sessionId = useUiStore((state) => state.chatSessionId);
  const setSessionId = useUiStore((state) => state.setChatSessionId);
  const storeScope = useUiStore((state) => state.askScope);
  const setStoreScope = useUiStore((state) => state.setAskScope);

  const [mounted, setMounted] = useState(false);
  const [override, setOverride] = useState<{ path: string; scope: AskScope } | null>(null);

  if (open && !mounted) setMounted(true);

  const contextScope = storeScope.type === "ALL" ? scopeFromPath(pathname) : storeScope;
  const scope = override && override.path === pathname ? override.scope : contextScope;
  const onAskPage = pathname.startsWith("/ask");

  function handleScopeChange(next: AskScope) {
    setStoreScope({ type: "ALL" });
    setOverride({ path: pathname, scope: next });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !event.defaultPrevented) setOpen(false);
  }

  function expand() {
    setOpen(false);
    router.push(sessionId ? `/ask?session=${sessionId}` : "/ask");
  }

  return (
    <>
      {open || onAskPage ? null : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask your vault"
          className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-teal text-primary-foreground shadow-lift transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:right-6 sm:bottom-6"
        >
          <MessageCircle className="size-6" aria-hidden />
        </button>
      )}

      {mounted ? (
        <div
          role="dialog"
          aria-label="Ask your vault"
          onKeyDown={handleKeyDown}
          className={`animate-in fade-in slide-in-from-bottom-4 fixed inset-0 z-40 ${open ? "flex" : "hidden"} flex-col overflow-hidden border-teal/15 bg-card shadow-lift duration-200 sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(42rem,calc(100dvh-3rem))] sm:w-[26rem] sm:rounded-2xl sm:border`}
        >
          <AskWorkspace
            variant="panel"
            sessionId={sessionId}
            onSessionChange={setSessionId}
            scope={scope}
            onScopeChange={handleScopeChange}
            onExpand={expand}
            onClose={() => setOpen(false)}
          />
        </div>
      ) : null}
    </>
  );
}
