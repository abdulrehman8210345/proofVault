import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/session";
import { route } from "@/server/http/route-handler";
import { cancelReminder } from "@/server/modules/reminders/reminders.service";

export const DELETE = route(
  async (_request: Request, context: RouteContext<"/api/reminders/[reminderId]">) => {
    const user = await requireUser();
    const { reminderId } = await context.params;

    await cancelReminder(user.id, reminderId);
    return NextResponse.json({ cancelled: true });
  },
);
