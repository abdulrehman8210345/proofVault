import "server-only";

import { startOfTodayIn } from "@/lib/deadlines";

import { findTimeZone } from "./users.repository";

export async function getUserToday(userId: string): Promise<Date> {
  return startOfTodayIn(await findTimeZone(userId));
}
