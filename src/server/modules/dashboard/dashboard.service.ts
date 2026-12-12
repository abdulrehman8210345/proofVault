import "server-only";

import { cache } from "react";

import { DocumentStatus } from "@/generated/prisma/enums";
import { daysBetween, shiftCalendarDays, toCalendarString } from "@/lib/deadlines";
import { getUserToday } from "@/server/modules/users/user-today";
import { getEntitlements, type Entitlements } from "@/server/modules/billing/billing.entitlements";
import { listUpcoming } from "@/server/modules/reminders/reminders.service";

import {
  countActiveItems,
  countClaimsWaitingOnUser,
  countDocumentsWithStatus,
  countOpenClaims,
  countVisibleDocuments,
  listItemsWithDeadlines,
  listOpenClaims,
  listRecentDocuments,
} from "./dashboard.repository";

const DEADLINE_WINDOW_DAYS = 90;
const EXPIRING_SOON_DAYS = 30;
const DEADLINES_SHOWN = 6;
const RECENT_DOCUMENTS_SHOWN = 6;
const CLAIMS_SHOWN = 5;
const REMINDERS_SHOWN = 4;

export const getCachedEntitlements = cache((userId: string): Promise<Entitlements> => getEntitlements(userId));

export type DashboardDeadline = {
  key: string;
  itemId: string;
  itemName: string;
  merchant: string | null;
  kind: "warranty" | "return";
  date: string;
  daysLeft: number;
};

export type DashboardData = {
  counts: { activeItems: number; documents: number; openClaims: number; expiringSoon: number };
  deadlines: DashboardDeadline[];
  recentDocuments: Awaited<ReturnType<typeof listRecentDocuments>>;
  openClaims: Awaited<ReturnType<typeof listOpenClaims>>;
  attention: { documentsToReview: number; documentsFailed: number; claimsWaitingOnYou: number };
  reminders: { id: string; remindAt: Date; type: string; itemName: string | null }[];
  entitlements: Entitlements;
};

function collectDeadlines(
  items: Awaited<ReturnType<typeof listItemsWithDeadlines>>,
  today: Date,
  until: Date,
): DashboardDeadline[] {
  const inWindow = (date: Date | null): date is Date => date !== null && date >= today && date <= until;

  return items
    .flatMap((item) => [
      { kind: "warranty" as const, date: item.warrantyEndsAt, item },
      { kind: "return" as const, date: item.returnDeadline, item },
    ])
    .filter((entry): entry is typeof entry & { date: Date } => inWindow(entry.date))
    .map(({ kind, date, item }) => ({
      key: `${item.id}:${kind}`,
      itemId: item.id,
      itemName: item.name,
      merchant: item.merchant,
      kind,
      date: toCalendarString(date) ?? "",
      daysLeft: daysBetween(today, date),
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export async function getDashboard(userId: string): Promise<DashboardData> {
  const today = await getUserToday(userId);
  const [activeItems, documents, openClaimCount, waitingOnUser, toReview, failed, itemsWithDeadlines, recentDocuments, openClaims, reminders, entitlements] =
    await Promise.all([
      countActiveItems(userId),
      countVisibleDocuments(userId),
      countOpenClaims(userId),
      countClaimsWaitingOnUser(userId),
      countDocumentsWithStatus(userId, DocumentStatus.NEEDS_REVIEW),
      countDocumentsWithStatus(userId, DocumentStatus.FAILED),
      listItemsWithDeadlines(userId, today, shiftCalendarDays(today, DEADLINE_WINDOW_DAYS)),
      listRecentDocuments(userId, RECENT_DOCUMENTS_SHOWN),
      listOpenClaims(userId, CLAIMS_SHOWN),
      listUpcoming(userId, REMINDERS_SHOWN),
      getCachedEntitlements(userId),
    ]);

  const deadlines = collectDeadlines(itemsWithDeadlines, today, shiftCalendarDays(today, DEADLINE_WINDOW_DAYS));

  return {
    counts: {
      activeItems,
      documents,
      openClaims: openClaimCount,
      expiringSoon: deadlines.filter((deadline) => deadline.daysLeft <= EXPIRING_SOON_DAYS).length,
    },
    deadlines: deadlines.slice(0, DEADLINES_SHOWN),
    recentDocuments,
    openClaims,
    attention: { documentsToReview: toReview, documentsFailed: failed, claimsWaitingOnYou: waitingOnUser },
    reminders: reminders.map((reminder) => ({
      id: reminder.id,
      remindAt: reminder.remindAt,
      type: reminder.type,
      itemName: reminder.item?.name ?? null,
    })),
    entitlements,
  };
}
