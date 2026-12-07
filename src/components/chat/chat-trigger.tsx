"use client";

import type { ReactNode } from "react";

import type { AskScope } from "@/lib/validators/ask.schema";
import { useUiStore } from "@/stores/ui-store";

type ChatTriggerProps = { className?: string; scope?: AskScope; children: ReactNode };

export function ChatTrigger({ className, scope, children }: ChatTriggerProps) {
  const openChat = useUiStore((state) => state.openChat);

  return (
    <button type="button" className={className} onClick={() => openChat(scope)}>
      {children}
    </button>
  );
}
