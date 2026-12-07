import { NextResponse } from "next/server";

import { renameSessionSchema } from "@/lib/validators/ask.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { deleteSession, getSession, renameSession } from "@/server/modules/ask/ask.service";

export const GET = route(
  async (_request: Request, context: RouteContext<"/api/ask/sessions/[sessionId]">) => {
    const user = await requireUser();
    const { sessionId } = await context.params;

    const session = await getSession(user.id, sessionId);
    return NextResponse.json({ session }, { headers: { "Cache-Control": "private, no-store" } });
  },
);

export const PATCH = route(
  async (request: Request, context: RouteContext<"/api/ask/sessions/[sessionId]">) => {
    const user = await requireUser();
    const { sessionId } = await context.params;
    const { title } = await parseJsonBody(request, renameSessionSchema);

    await renameSession(user.id, sessionId, title);
    return NextResponse.json({ renamed: true });
  },
);

export const DELETE = route(
  async (_request: Request, context: RouteContext<"/api/ask/sessions/[sessionId]">) => {
    const user = await requireUser();
    const { sessionId } = await context.params;

    await deleteSession(user.id, sessionId);
    return NextResponse.json({ deleted: true });
  },
);
