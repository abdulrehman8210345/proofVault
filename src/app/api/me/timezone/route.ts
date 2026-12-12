import { NextResponse } from "next/server";

import { detectTimeZoneSchema } from "@/lib/validators/user.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { adoptDeviceTimeZone } from "@/server/modules/users/users.service";

export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const { timezone } = await parseJsonBody(request, detectTimeZoneSchema);

  const changed = await adoptDeviceTimeZone(user.id, timezone);
  return NextResponse.json({ changed });
});
