import type { EvidenceEventType } from "@/generated/prisma/enums";

export type TimelineEvent = {
  id: string;
  seq: number;
  type: EvidenceEventType;
  subjectType: string;
  subjectId: string;
  subjectLabel: string | null;
  payload: Record<string, unknown>;
  eventHash: string;
  occurredAt: string;
};

export type TimelinePage = { events: TimelineEvent[]; nextBeforeSeq: number | null };

export type ChainStatus = {
  verifiedAt: string;
  ok: boolean;
  verifiedUpToSeq: number;
  brokenAtSeq: number | null;
  reason: string | null;
} | null;
