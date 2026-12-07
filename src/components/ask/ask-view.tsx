"use client";

import { useQueryState } from "nuqs";
import { useEffect, useState } from "react";

import type { AskScope } from "@/lib/validators/ask.schema";
import { useUiStore } from "@/stores/ui-store";

import { AskWorkspace } from "./ask-workspace";

export function AskView() {
  const [sessionId, setSessionId] = useQueryState("session");
  const [scope, setScope] = useState<AskScope>(() => useUiStore.getState().askScope);

  useEffect(() => {
    useUiStore.getState().setAskScope({ type: "ALL" });
  }, []);

  return (
    <AskWorkspace
      variant="page"
      sessionId={sessionId}
      onSessionChange={(id) => void setSessionId(id)}
      scope={scope}
      onScopeChange={setScope}
    />
  );
}
