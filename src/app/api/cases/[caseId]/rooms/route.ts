import { NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { addRoom } from "@/server/modules/cases/cases.service";

const bodySchema = z.object({ name: z.string().trim().min(1).max(80) });

export const POST = route(async (request: Request, context: RouteContext<"/api/cases/[caseId]/rooms">) => {
  const user = await requireUser();
  const { caseId } = await context.params;
  const { name } = await parseJsonBody(request, bodySchema);

  const room = await addRoom(user.id, { caseId, name });
  return NextResponse.json({ id: room.id }, { status: 201 });
});
