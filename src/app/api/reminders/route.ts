import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { listUpcoming } from "@/server/modules/reminders/reminders.service";

const REMINDERS_PAGE = 100;

export const GET = route(async () => {
  const user = await requireUser();
  const reminders = await listUpcoming(user.id, REMINDERS_PAGE);

  return NextResponse.json(
    {
      reminders: reminders.map(({ id, type, remindAt, item, case: linkedCase }) => ({
        id,
        type,
        remindAt,
        item,
        case: linkedCase,
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
