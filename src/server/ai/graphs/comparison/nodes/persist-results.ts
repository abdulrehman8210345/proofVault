import "server-only";

import { EvidenceEventType } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { withTransaction } from "@/server/db/transaction";
import {
  completeComparison,
  replaceFindings,
} from "@/server/modules/cases/comparisons.repository";
import { failComparisons } from "@/server/modules/cases/comparisons.service";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import type { PhotoFinding } from "@/server/ai/schemas/photo-findings.schema";

import type { ComparisonStateType, ComparisonStateUpdate, RoomResult } from "../comparison.state";

const CAUSE_LABELS: Record<PhotoFinding["likelyCause"], string> = {
  NORMAL_WEAR: "normal wear",
  DAMAGE: "damage",
  CLEANLINESS: "cleanliness",
  MISSING_ITEM: "a missing item",
  UNKNOWN: "unclear from the photos",
};

function toFindingRow(finding: PhotoFinding) {
  return {
    area: finding.area,
    description: `${finding.description} (Likely cause: ${CAUSE_LABELS[finding.likelyCause]}.)`,
    severity: finding.severity,
    confidence: finding.confidence,
    regionHint: (finding.regionHint ?? undefined) as Prisma.InputJsonValue | undefined,
  };
}

async function saveResult(userId: string, caseId: string, result: RoomResult): Promise<void> {
  await withTransaction(async (tx) => {
    const completed = await completeComparison(
      result.comparisonId,
      { summary: result.summary, modelName: result.modelName },
      tx,
    );
    if (!completed) return;

    await replaceFindings(result.comparisonId, result.findings.map(toFindingRow), tx);
    await appendEvent(
      {
        userId,
        type: EvidenceEventType.COMPARISON_COMPLETED,
        subjectType: EVIDENCE_SUBJECT.CASE,
        subjectId: caseId,
        payload: {
          caseId,
          roomId: result.roomId,
          comparisonId: result.comparisonId,
          findingCount: result.findings.length,
        },
      },
      tx,
    );
  });
}

export async function persistResults(state: ComparisonStateType): Promise<ComparisonStateUpdate> {
  for (const result of state.verified) {
    if (result.failureReason) {
      await failComparisons(
        state.userId,
        [result.comparisonId],
        result.failureReason,
        state.comparisonIds,
      );
    } else {
      await saveResult(state.userId, state.caseId, result);
    }
  }

  return {};
}
