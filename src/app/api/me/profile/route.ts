import { NextResponse } from "next/server";

import { updateProfileSchema } from "@/lib/validators/user.schema";
import { requireUser } from "@/server/auth/session";
import { parseJsonBody, route } from "@/server/http/route-handler";
import { getProfile, updateProfile } from "@/server/modules/users/users.service";

export const GET = route(async () => {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  return NextResponse.json({ profile }, { headers: { "Cache-Control": "private, no-store" } });
});

export const PATCH = route(async (request: Request) => {
  const user = await requireUser();
  const input = await parseJsonBody(request, updateProfileSchema);

  await updateProfile(user.id, input);
  return NextResponse.json({ updated: true });
});
