import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { requestDataExport } from "@/server/modules/users/users.service";

export const POST = route(async () => {
  const user = await requireUser();
  const { exportId } = await requestDataExport(user.id);
  return NextResponse.json({ queued: true, exportId }, { status: 202 });
});
