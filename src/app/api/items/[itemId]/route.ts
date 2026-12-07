import { NextResponse } from "next/server";

import { updateItemSchema } from "@/lib/validators/item.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getItemDetail, updateItem } from "@/server/modules/items/items.service";

export const GET = route(
  async (_request: Request, context: RouteContext<"/api/items/[itemId]">) => {
    const user = await requireUser();
    const { itemId } = await context.params;

    const item = await getItemDetail(user.id, itemId);
    return NextResponse.json(item, { headers: { "Cache-Control": "private, no-store" } });
  },
);

export const PATCH = route(
  async (request: Request, context: RouteContext<"/api/items/[itemId]">) => {
    const user = await requireUser();
    const { itemId } = await context.params;
    const body = await request.json();

    const item = await updateItem(user.id, updateItemSchema.parse({ ...body, itemId }));
    return NextResponse.json({ id: item.id, needsReview: item.needsReview });
  },
);
