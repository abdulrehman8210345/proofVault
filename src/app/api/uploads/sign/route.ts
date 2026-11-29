import { NextResponse } from "next/server";

import { signUploadsSchema } from "@/lib/validators/upload.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { requestUploadUrls } from "@/server/modules/documents/documents.service";

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const { files } = await parseJsonBody(request, signUploadsSchema);

  const uploads = await requestUploadUrls(user.id, files);

  return NextResponse.json({ uploads });
});
