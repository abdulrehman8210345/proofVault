import { NextResponse, type NextRequest } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import {
  getDocumentDownloadUrl,
  getDocumentThumbnailUrl,
} from "@/server/modules/documents/documents.service";

export const GET = route(
  async (request: NextRequest, context: RouteContext<"/api/documents/[documentId]/download">) => {
    const user = await requireUser();
    const { documentId } = await context.params;
    const inline = request.nextUrl.searchParams.get("inline") === "1";

    const wantsThumbnail = request.nextUrl.searchParams.get("thumb") === "1";
    const url = wantsThumbnail
      ? await getDocumentThumbnailUrl(user.id, documentId)
      : await getDocumentDownloadUrl(user.id, documentId, inline);

    const response = NextResponse.redirect(url, 302);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  },
);
