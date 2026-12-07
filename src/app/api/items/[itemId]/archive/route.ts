import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { archiveItem } from "@/server/modules/items/items.service";

export const POST = route(
  async (_request: Request, context: RouteContext<"/api/items/[itemId]/archive">) => {
    const user = await requireUser();
    const { itemId } = await context.params;

    await archiveItem(user.id, itemId);
    return NextResponse.json({ archived: true });
  },
);
