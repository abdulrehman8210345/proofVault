import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { deleteRoom } from "@/server/modules/cases/cases.service";

export const DELETE = route(async (_request: Request, context: RouteContext<"/api/rooms/[roomId]">) => {
  const user = await requireUser();
  const { roomId } = await context.params;

  await deleteRoom(user.id, roomId);
  return NextResponse.json({ deleted: true });
});
