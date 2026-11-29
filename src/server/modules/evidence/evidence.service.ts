import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { EvidenceEventType } from "@/generated/prisma/enums";
import { withTransaction, type DbClient } from "@/server/db/transaction";

import {
  GENESIS_HASH,
  canonicalize,
  computeEventHash,
  sha256Hex,
  signEventHash,
} from "./evidence.hashing";
import { findLastEvent, insertEvent, lockUserChain } from "./evidence.repository";

export const EVIDENCE_SUBJECT = {
  DOCUMENT: "document",
  ITEM: "item",
  CASE: "case",
  FINDING: "finding",
  CLAIM: "claim",
  PURCHASE: "purchase",
  CHAIN: "chain",
} as const;

export type AppendEventParams = {
  userId: string;
  type: EvidenceEventType;
  subjectType: string;
  subjectId: string;
  payload: Record<string, unknown>;
};

async function appendInTransaction(db: DbClient, params: AppendEventParams) {
  const { userId, type, subjectType, subjectId, payload } = params;

  await lockUserChain(db, userId);

  const last = await findLastEvent(db, userId);
  const seq = (last?.seq ?? 0) + 1;
  const prevHash = last?.eventHash ?? GENESIS_HASH;
  const occurredAt = new Date();

  const canonicalPayload = canonicalize(payload);
  const payloadHash = sha256Hex(canonicalPayload);
  const eventHash = computeEventHash({
    prevHash,
    seq,
    type,
    subjectType,
    subjectId,
    payloadHash,
    occurredAt,
  });

  return insertEvent(db, {
    userId,
    seq,
    type,
    subjectType,
    subjectId,
    payload: JSON.parse(canonicalPayload) as Prisma.InputJsonValue,
    payloadHash,
    prevHash,
    eventHash,
    signature: signEventHash(eventHash),
    occurredAt,
  });
}

export function appendEvent(params: AppendEventParams, db?: DbClient) {
  if (db) return appendInTransaction(db, params);
  return withTransaction((tx) => appendInTransaction(tx, params));
}
