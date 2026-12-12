import "server-only";

import type { LangGraphRunnableConfig } from "@langchain/langgraph";

import { lookupItemDatesTool } from "@/server/ai/tools/lookup-item-dates.tool";
import { isSameProduct } from "@/server/modules/items/item-matching";
import { listActiveItemsForUser } from "@/server/modules/items/items.repository";

import { emit } from "../emit";
import type { FoundItemDates, QaStateType, QaStateUpdate } from "../qa.state";

const MAX_ITEMS_FOR_MENTION = 3;
const MAX_ITEMS_FOR_OVERVIEW = 25;
const ACTIVE_ITEM_SCAN_LIMIT = 50;

async function resolveItemIds(state: QaStateType): Promise<string[]> {
  if (state.scope.type === "ITEM") return [state.scope.id];
  if (state.scope.type === "CASE") return [];

  const items = await listActiveItemsForUser(state.userId, ACTIVE_ITEM_SCAN_LIMIT);
  const mention = state.itemMention;
  const matching = mention
    ? items.filter((item) => isSameProduct({ name: item.name }, { name: mention }))
    : items;

  const limit = mention ? MAX_ITEMS_FOR_MENTION : MAX_ITEMS_FOR_OVERVIEW;
  return matching.slice(0, limit).map((item) => item.id);
}

export async function lookupFacts(
  state: QaStateType,
  config: LangGraphRunnableConfig,
): Promise<QaStateUpdate> {
  if (!state.needsDateFacts) return { dateFacts: [] };

  emit(config, { type: "status", message: "Checking your dates…" });

  const itemIds = await resolveItemIds(state);
  const results = await Promise.all(
    itemIds.map((itemId) =>
      lookupItemDatesTool.invoke(
        { itemId },
        { configurable: { userId: state.userId, subject: state.subject } },
      ),
    ),
  );

  return {
    dateFacts: results.filter((result): result is FoundItemDates => result.found),
  };
}
