import "server-only";

import { tool } from "@langchain/core/tools";
import { z } from "zod";

import { toCalendarString } from "@/lib/deadlines";
import { computeItemDateFacts, type ItemDateFacts } from "@/lib/item-date-facts";
import { findItemForUser } from "@/server/modules/items/items.repository";
import { getUserToday } from "@/server/modules/users/user-today";

import { readToolUserId } from "./tool-context";

export type ItemDatesResult =
  | { found: false }
  | ({ found: true; itemId: string; name: string; today: string } & ItemDateFacts);

export const lookupItemDatesTool = tool(
  async ({ itemId }, config): Promise<ItemDatesResult> => {
    const userId = readToolUserId(config);
    const item = await findItemForUser(userId, itemId);
    if (!item) return { found: false };

    const today = await getUserToday(userId);
    return {
      found: true,
      itemId: item.id,
      name: item.name,
      today: toCalendarString(today) ?? "",
      ...computeItemDateFacts(
        {
          purchaseDate: toCalendarString(item.purchaseDate),
          warrantyEndsAt: toCalendarString(item.warrantyEndsAt),
          returnDeadline: toCalendarString(item.returnDeadline),
        },
        today,
      ),
    };
  },
  {
    name: "lookup_item_dates",
    description:
      "Returns the purchase date, warranty end date, return deadline and the days remaining for one item. The numbers are computed by code, never estimated.",
    schema: z.object({ itemId: z.string().describe("The id of the item to look up.") }),
  },
);
