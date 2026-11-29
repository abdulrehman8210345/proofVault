import "server-only";

import type { EvidenceEvent } from "@/generated/prisma/client";

import {
  computeEventHash,
  hashPayload,
  isSignatureValid,
  GENESIS_HASH,
} from "./evidence.hashing";
import { listEventsAfterSeq } from "./evidence.repository";

const BATCH_SIZE = 500;

export type ChainBreakReason =
  | "SEQUENCE_GAP"
  | "PREV_HASH_MISMATCH"
  | "PAYLOAD_HASH_MISMATCH"
  | "EVENT_HASH_MISMATCH"
  | "INVALID_SIGNATURE";

export type ChainVerification =
  | { ok: true; eventsChecked: number; lastSeq: number }
  | { ok: false; eventsChecked: number; brokenAtSeq: number; reason: ChainBreakReason };

function findBreak(
  event: EvidenceEvent,
  expectedSeq: number,
  expectedPrevHash: string,
): ChainBreakReason | null {
  if (event.seq !== expectedSeq) return "SEQUENCE_GAP";
  if (event.prevHash !== expectedPrevHash) return "PREV_HASH_MISMATCH";
  if (event.payloadHash !== hashPayload(event.payload)) return "PAYLOAD_HASH_MISMATCH";

  const recomputedEventHash = computeEventHash({
    prevHash: event.prevHash,
    seq: event.seq,
    type: event.type,
    subjectType: event.subjectType,
    subjectId: event.subjectId,
    payloadHash: event.payloadHash,
    occurredAt: event.occurredAt,
  });
  if (event.eventHash !== recomputedEventHash) return "EVENT_HASH_MISMATCH";

  if (!isSignatureValid(event.eventHash, event.signature)) return "INVALID_SIGNATURE";

  return null;
}

export async function verifyChain(userId: string): Promise<ChainVerification> {
  let lastSeq = 0;
  let lastHash = GENESIS_HASH;
  let eventsChecked = 0;

  while (true) {
    const batch = await listEventsAfterSeq(userId, lastSeq, BATCH_SIZE);
    if (batch.length === 0) return { ok: true, eventsChecked, lastSeq };

    for (const event of batch) {
      const reason = findBreak(event, lastSeq + 1, lastHash);
      if (reason) return { ok: false, eventsChecked, brokenAtSeq: lastSeq + 1, reason };

      lastSeq = event.seq;
      lastHash = event.eventHash;
      eventsChecked += 1;
    }
  }
}
