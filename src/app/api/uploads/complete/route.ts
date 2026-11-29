import { NextResponse } from "next/server";

import { completeUploadSchema } from "@/lib/validators/upload.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { completeUpload } from "@/server/modules/documents/documents.service";

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const { documentId } = await parseJsonBody(request, completeUploadSchema);

  const { status } = await completeUpload(user.id, documentId);

  return NextResponse.json({ status });
});
