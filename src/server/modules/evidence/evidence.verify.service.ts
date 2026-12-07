import "server-only";

import { EvidenceEventType } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { evidenceVerifyRequested } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import { enforceRateLimit } from "@/server/security/rate-limit";

import { appendEvent, EVIDENCE_SUBJECT, listEvents } from "./evidence.service";
import { verifyChain, type ChainVerification } from "./evidence.verification";

export type LatestVerification = {
  verifiedAt: Date;
  ok: boolean;
  verifiedUpToSeq: number;
  brokenAtSeq: number | null;
  reason: string | null;
} | null;

export async function requestChainVerification(userId: string): Promise<void> {
  await enforceRateLimit(userId, "MUTATION");

  try {
    await inngest.send(evidenceVerifyRequested.create({ userId }));
  } catch (error) {
    createLogger({ module: "evidence", userId }).error(
      { err: error, event: "evidence.verify_not_queued" },
      "Could not queue chain verification",
    );
    throw new ProviderError();
  }
}

export async function runChainVerification(userId: string): Promise<ChainVerification> {
  const result = await verifyChain(userId);

  await appendEvent({
    userId,
    type: EvidenceEventType.CHAIN_VERIFIED,
    subjectType: EVIDENCE_SUBJECT.CHAIN,
    subjectId: userId,
    payload: result.ok
      ? { result: "ok", verifiedUpToSeq: result.lastSeq, eventsChecked: result.eventsChecked }
      : {
          result: "broken",
          verifiedUpToSeq: result.brokenAtSeq - 1,
          brokenAtSeq: result.brokenAtSeq,
          reason: result.reason,
          eventsChecked: result.eventsChecked,
        },
  });

  return result;
}

export async function getLatestVerification(userId: string): Promise<LatestVerification> {
  const [latest] = await listEvents(userId, { type: EvidenceEventType.CHAIN_VERIFIED, limit: 1 });
  if (!latest) return null;

  const payload = latest.payload as {
    result: "ok" | "broken";
    verifiedUpToSeq: number;
    brokenAtSeq?: number;
    reason?: string;
  };

  return {
    verifiedAt: latest.occurredAt,
    ok: payload.result === "ok",
    verifiedUpToSeq: payload.verifiedUpToSeq,
    brokenAtSeq: payload.brokenAtSeq ?? null,
    reason: payload.reason ?? null,
  };
}
