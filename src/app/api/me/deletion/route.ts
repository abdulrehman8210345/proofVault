import { NextResponse } from "next/server";

import { requireUser, requireUserAllowingPendingDeletion } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import {
  cancelAccountDeletion,
  requestAccountDeletion,
} from "@/server/modules/users/users.service";

export const POST = route(async () => {
  const user = await requireUser();
  const { scheduledFor } = await requestAccountDeletion(user.id);
  return NextResponse.json({ scheduledFor }, { status: 202 });
});

export const DELETE = route(async () => {
  const user = await requireUserAllowingPendingDeletion();
  await cancelAccountDeletion(user.id);
  return NextResponse.json({ cancelled: true });
});
