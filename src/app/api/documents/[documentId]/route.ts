import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { softDeleteDocument } from "@/server/modules/documents/documents.service";

export const DELETE = route(
  async (_request: Request, context: RouteContext<"/api/documents/[documentId]">) => {
    const user = await requireUser();
    const { documentId } = await context.params;

    await softDeleteDocument(user.id, documentId);
    return NextResponse.json({ deleted: true });
  },
);
