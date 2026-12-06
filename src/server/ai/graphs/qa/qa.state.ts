import { Annotation } from "@langchain/langgraph";

import type { AskScope } from "@/lib/validators/ask.schema";
import type { AiRunSubject } from "@/server/ai/ai-runs";
import type { CitationSource } from "@/server/ai/citations";
import type { Groundedness } from "@/server/ai/schemas/groundedness.schema";
import type { ItemDatesResult } from "@/server/ai/tools/lookup-item-dates.tool";
import type { SearchHit } from "@/server/modules/search/search.service";

import { lastValue } from "../state-helpers";

export type HistoryMessage = { role: "USER" | "ASSISTANT"; content: string };

export type FoundItemDates = Extract<ItemDatesResult, { found: true }>;

export const QaState = Annotation.Root({
  userId: Annotation<string>(),
  question: Annotation<string>(),
  scope: Annotation<AskScope>(),
  history: Annotation<HistoryMessage[]>(),
  subject: Annotation<AiRunSubject>(),
  standaloneQuestion: lastValue<string>(() => ""),
  searchQuery: lastValue<string>(() => ""),
  needsDateFacts: lastValue<boolean>(() => false),
  itemMention: lastValue<string | null>(() => null),
  dateFacts: lastValue<FoundItemDates[]>(() => []),
  retrieved: lastValue<SearchHit[]>(() => []),
  relevant: lastValue<SearchHit[]>(() => []),
  rewriteCount: lastValue<number>(() => 0),
  sources: lastValue<CitationSource[]>(() => []),
  answer: lastValue<string>(() => ""),
  isNotFoundAnswer: lastValue<boolean>(() => false),
  aiRunId: lastValue<string | null>(() => null),
  groundedness: lastValue<Groundedness | null>(() => null),
});

export type QaStateType = typeof QaState.State;
export type QaStateUpdate = typeof QaState.Update;
