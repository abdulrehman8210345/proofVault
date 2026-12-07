import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import {
  getLatestVerification,
  requestChainVerification,
} from "@/server/modules/evidence/evidence.verify.service";

export const GET = route(async () => {
  const user = await requireUser();
  const verification = await getLatestVerification(user.id);
  return NextResponse.json({ verification }, { headers: { "Cache-Control": "private, no-store" } });
});

export const POST = route(async () => {
  const user = await requireUser();
  await requestChainVerification(user.id);
  return NextResponse.json({ queued: true }, { status: 202 });
});
