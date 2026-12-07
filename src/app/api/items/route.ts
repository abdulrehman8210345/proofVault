import { NextResponse, type NextRequest } from "next/server";

import { createItemSchema, listItemsQuerySchema } from "@/lib/validators/item.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { createManualItem, listItems } from "@/server/modules/items/items.service";

export const GET = route(async (request: NextRequest) => {
  const user = await requireUser();
  const query = listItemsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));

  const result = await listItems(user.id, query);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const body = createItemSchema.parse(await request.json());

  const item = await createManualItem(user.id, body);
  return NextResponse.json({ id: item.id }, { status: 201 });
});
