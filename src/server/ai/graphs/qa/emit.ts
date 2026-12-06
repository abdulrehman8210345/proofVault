import "server-only";

import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import type { AskStreamEvent } from "@/server/ai/ask-events";

export function emit(config: LangGraphRunnableConfig, event: AskStreamEvent): void {
  config.writer?.(event);
}
