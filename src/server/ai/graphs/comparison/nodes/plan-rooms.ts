import "server-only";

import { ComparisonStatus } from "@/generated/prisma/enums";
import { findComparisonsForUser, markComparisonRunning } from "@/server/modules/cases/comparisons.repository";

import type { ComparisonPlan, ComparisonStateType, ComparisonStateUpdate } from "../comparison.state";

export async function planRooms(state: ComparisonStateType): Promise<ComparisonStateUpdate> {
  const comparisons = await findComparisonsForUser(state.userId, state.comparisonIds);
  const runnable = comparisons.filter(
    (comparison) =>
      comparison.caseId === state.caseId &&
      (comparison.status === ComparisonStatus.PENDING ||
        comparison.status === ComparisonStatus.RUNNING),
  );

  const plans: ComparisonPlan[] = [];
  for (const comparison of runnable) {
    if (comparison.status === ComparisonStatus.PENDING) await markComparisonRunning(comparison.id);

    plans.push({
      comparisonId: comparison.id,
      roomId: comparison.roomId,
      roomName: comparison.room.name,
      moveInDocumentId: comparison.moveInDocumentId,
      moveOutDocumentId: comparison.moveOutDocumentId,
    });
  }

  return { plans };
}
