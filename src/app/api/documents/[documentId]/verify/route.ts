import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { verifyDocumentFile } from "@/server/modules/documents/documents.query.service";

export const POST = route(
  async (_request: Request, context: RouteContext<"/api/documents/[documentId]/verify">) => {
    const user = await requireUser();
    const { documentId } = await context.params;

    return NextResponse.json(await verifyDocumentFile(user.id, documentId));
  },
);
