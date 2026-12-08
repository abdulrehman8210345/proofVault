import { NextResponse } from "next/server";

import { assignPhotoSchema } from "@/lib/validators/case.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { assignPhoto } from "@/server/modules/cases/cases.service";

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const input = await parseJsonBody(request, assignPhotoSchema);

  await assignPhoto(user.id, input);
  return NextResponse.json({ assigned: true });
});
