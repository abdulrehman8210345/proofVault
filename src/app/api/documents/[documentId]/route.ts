import { NextResponse } from "next/server";

import { patchDocumentBodySchema } from "@/lib/validators/document.schema";
import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getDocumentDetail } from "@/server/modules/documents/documents.query.service";
import { softDeleteDocument, updateDocumentMeta } from "@/server/modules/documents/documents.service";

export const GET = route(
  async (_request: Request, context: RouteContext<"/api/documents/[documentId]">) => {
    const user = await requireUser();
    const { documentId } = await context.params;

    const document = await getDocumentDetail(user.id, documentId);
    return NextResponse.json(document, { headers: { "Cache-Control": "private, no-store" } });
  },
);

export const PATCH = route(
  async (request: Request, context: RouteContext<"/api/documents/[documentId]">) => {
    const user = await requireUser();
    const { documentId } = await context.params;
    const body = patchDocumentBodySchema.parse(await request.json());

    await updateDocumentMeta(user.id, { documentId, ...body });
    return NextResponse.json({ updated: true });
  },
);

export const DELETE = route(
  async (_request: Request, context: RouteContext<"/api/documents/[documentId]">) => {
    const user = await requireUser();
    const { documentId } = await context.params;

    await softDeleteDocument(user.id, documentId);
    return NextResponse.json({ deleted: true });
  },
);
