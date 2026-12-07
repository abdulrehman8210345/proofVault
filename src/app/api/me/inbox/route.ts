import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { getInboxAddress, rotateInboxToken } from "@/server/modules/users/users.service";

export const GET = route(async () => {
  const user = await requireUser();
  const inbox = await getInboxAddress(user.id);
  return NextResponse.json(inbox, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = route(async () => {
  const user = await requireUser();
  const inbox = await rotateInboxToken(user.id);
  return NextResponse.json(inbox);
});
