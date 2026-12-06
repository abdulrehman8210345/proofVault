import "server-only";

import type { ToolRunnableConfig } from "@langchain/core/tools";

import type { AiRunSubject } from "../ai-runs";

export function readToolUserId(config: ToolRunnableConfig | undefined): string {
  const userId = config?.configurable?.userId;
  if (typeof userId !== "string" || userId === "") {
    throw new Error("A tool ran without a user in its run config");
  }

  return userId;
}

export function readToolSubject(config: ToolRunnableConfig | undefined): AiRunSubject | undefined {
  return config?.configurable?.subject as AiRunSubject | undefined;
}
