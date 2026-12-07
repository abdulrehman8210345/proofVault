import "server-only";

import { prisma } from "@/server/db/client";
import type { ListTimelineQuery } from "@/lib/validators/user.schema";

import { EVIDENCE_SUBJECT, listEvents } from "./evidence.service";

async function resolveLabels(userId: string, subjects: Array<{ subjectType: string; subjectId: string }>) {
  const idsOf = (type: string) => [...new Set(subjects.filter((s) => s.subjectType === type).map((s) => s.subjectId))];

  const [documents, items, cases] = await Promise.all([
    prisma.document.findMany({
      where: { userId, id: { in: idsOf(EVIDENCE_SUBJECT.DOCUMENT) } },
      select: { id: true, originalFilename: true },
    }),
    prisma.item.findMany({ where: { userId, id: { in: idsOf(EVIDENCE_SUBJECT.ITEM) } }, select: { id: true, name: true } }),
    prisma.case.findMany({ where: { userId, id: { in: idsOf(EVIDENCE_SUBJECT.CASE) } }, select: { id: true, title: true } }),
  ]);

  const labels = new Map<string, string>();
  for (const document of documents) labels.set(`${EVIDENCE_SUBJECT.DOCUMENT}:${document.id}`, document.originalFilename);
  for (const item of items) labels.set(`${EVIDENCE_SUBJECT.ITEM}:${item.id}`, item.name);
  for (const found of cases) labels.set(`${EVIDENCE_SUBJECT.CASE}:${found.id}`, found.title);
  return labels;
}

export async function listTimeline(userId: string, { type, beforeSeq, limit }: ListTimelineQuery) {
  const rows = await listEvents(userId, { type, beforeSeq, limit: limit + 1 });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const labels = await resolveLabels(userId, page);

  return {
    events: page.map((event) => ({
      ...event,
      subjectLabel: labels.get(`${event.subjectType}:${event.subjectId}`) ?? null,
    })),
    nextBeforeSeq: hasMore ? page[page.length - 1].seq : null,
  };
}
