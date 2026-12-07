import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { retryProcessing } from "@/server/modules/documents/documents.service";

export const POST = route(
  async (_request: Request, context: RouteContext<"/api/documents/[documentId]/retry">) => {
    const user = await requireUser();
    const { documentId } = await context.params;

    await retryProcessing(user.id, documentId);
    return NextResponse.json({ queued: true }, { status: 202 });
  },
);
