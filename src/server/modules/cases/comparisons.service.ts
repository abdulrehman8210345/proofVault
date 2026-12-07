import "server-only";

import { randomUUID } from "node:crypto";

import {
  ComparisonStatus,
  EvidenceEventType,
  MovePhase,
  UsageMetric,
  type FindingDecision,
} from "@/generated/prisma/enums";
import { FREE_PLAN_LIMITS, LIFETIME_PERIOD_KEY, MAX_PAIRS_PER_ROOM } from "@/lib/constants";
import type { DecideFindingInput, RequestComparisonInput } from "@/lib/validators/case.schema";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import { ConflictError, NotFoundError, ProviderError, QuotaError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { comparisonRequested } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";
import { hasPaidDisputePack } from "@/server/modules/billing/billing.repository";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { enforceRateLimit } from "@/server/security/rate-limit";

import { findCaseForUser, listRooms } from "./cases.repository";
import {
  countActiveComparisons,
  countPendingFindings,
  createComparisons,
  findComparisonsForUser,
  findFindingForUser,
  listCaseComparisons,
  listComparisonStatuses,
  listReadyRoomPhotos,
  markComparisonFailed,
  updateFindingDecision,
} from "./comparisons.repository";

const QUEUE_FAILURE_REASON = "The comparison could not be queued.";

export async function failComparisons(
  userId: string,
  comparisonIds: string[],
  reason: string,
  batchIds: string[] = comparisonIds,
): Promise<number> {
  const owned = await findComparisonsForUser(userId, comparisonIds);

  const failedRooms = new Set<string>();
  let failedCount = 0;
  for (const comparison of owned) {
    if (await markComparisonFailed(comparison.id, reason)) {
      failedCount += 1;
      failedRooms.add(comparison.roomId);
    }
  }
  if (failedCount === 0 || (await hasPaidDisputePack(userId))) return failedCount;

  const statuses = await listComparisonStatuses(batchIds);
  const roomsToRefund = [...failedRooms].filter((roomId) =>
    statuses
      .filter((entry) => entry.roomId === roomId)
      .every((entry) => entry.status === ComparisonStatus.FAILED),
  );

  if (roomsToRefund.length > 0) {
    await refundQuota({
      userId,
      metric: UsageMetric.COMPARISONS,
      periodKey: LIFETIME_PERIOD_KEY,
      amount: roomsToRefund.length,
    });
  }

  return failedCount;
}

export async function requestComparison(
  userId: string,
  { caseId, roomIds }: RequestComparisonInput,
): Promise<{ comparisonIds: string[] }> {
  await enforceRateLimit(userId, "COMPARISON");
  const uniqueRoomIds = [...new Set(roomIds)];

  if (!(await findCaseForUser(userId, caseId))) throw new NotFoundError();

  const rooms = (await listRooms(caseId)).filter((room) => uniqueRoomIds.includes(room.id));
  if (rooms.length !== uniqueRoomIds.length) throw new NotFoundError();

  const photos = await listReadyRoomPhotos(caseId);
  const roomsMissingPhotos: string[] = [];

  const rows = rooms.flatMap((room) => {
    const moveIn = photos.filter((p) => p.roomId === room.id && p.movePhase === MovePhase.MOVE_IN);
    const moveOut = photos.filter((p) => p.roomId === room.id && p.movePhase === MovePhase.MOVE_OUT);
    if (moveIn.length === 0 || moveOut.length === 0) {
      roomsMissingPhotos.push(room.name);
      return [];
    }

    const pairCount = Math.min(moveIn.length, moveOut.length, MAX_PAIRS_PER_ROOM);
    return Array.from({ length: pairCount }, (_, index) => ({
      id: randomUUID(),
      userId,
      caseId,
      roomId: room.id,
      moveInDocumentId: moveIn[index].id,
      moveOutDocumentId: moveOut[index].id,
      status: ComparisonStatus.PENDING,
    }));
  });

  if (roomsMissingPhotos.length > 0) {
    throw new ConflictError(
      `These rooms still need move-in and move-out photos: ${roomsMissingPhotos.join(", ")}.`,
    );
  }
  if ((await countActiveComparisons(uniqueRoomIds)) > 0) {
    throw new ConflictError("A comparison is already running for one of these rooms.");
  }

  await withTransaction(async (tx) => {
    if (!(await hasPaidDisputePack(userId, tx))) {
      const quota = await consumeQuota({
        userId,
        metric: UsageMetric.COMPARISONS,
        periodKey: LIFETIME_PERIOD_KEY,
        limit: FREE_PLAN_LIMITS.comparisonRooms,
        amount: rooms.length,
        db: tx,
      });
      if (!quota.allowed) {
        throw new QuotaError(
          "The free plan compares one room. Buy a Dispute Pack to compare every room.",
        );
      }
    }

    await createComparisons(rows, tx);
  });

  const comparisonIds = rows.map((row) => row.id);

  try {
    await inngest.send(
      comparisonRequested.create(
        { caseId, userId, comparisonIds },
        { id: `comparison-requested-${randomUUID()}` },
      ),
    );
  } catch (error) {
    createLogger({ module: "comparisons", userId }).error(
      { err: error, event: "comparisons.not_queued", caseId },
      "Could not queue the comparison",
    );
    await failComparisons(userId, comparisonIds, QUEUE_FAILURE_REASON);
    throw new ProviderError("We couldn't start the comparison. Please try again.");
  }

  return { comparisonIds };
}

export async function listComparisons(userId: string, caseId: string) {
  if (!(await findCaseForUser(userId, caseId))) throw new NotFoundError();

  const [comparisons, pendingFindings] = await Promise.all([
    listCaseComparisons(userId, caseId),
    countPendingFindings(caseId),
  ]);

  return { comparisons, pendingFindings };
}

export async function decideFinding(
  userId: string,
  { findingId, decision, note }: DecideFindingInput,
) {
  const finding = await findFindingForUser(userId, findingId);
  if (!finding) throw new NotFoundError();

  return withTransaction(async (tx) => {
    const updated = await updateFindingDecision(
      findingId,
      decision as FindingDecision,
      note ?? null,
      tx,
    );

    await appendEvent(
      {
        userId,
        type: EvidenceEventType.FINDING_DECIDED,
        subjectType: EVIDENCE_SUBJECT.FINDING,
        subjectId: findingId,
        payload: {
          findingId,
          comparisonId: finding.comparison.id,
          caseId: finding.comparison.caseId,
          roomId: finding.comparison.roomId,
          decision,
          note: note ?? null,
        },
      },
      tx,
    );

    return updated;
  });
}
