import "server-only";

import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { AiRunKind } from "@/generated/prisma/enums";
import { invokeStructured } from "@/server/ai/invoke-structured";
import {
  COMPARE_PHOTOS_SYSTEM_PROMPT,
  PROMPT_VERSION,
} from "@/server/ai/prompts/compare-photos.prompt";
import { photoComparisonSchema } from "@/server/ai/schemas/photo-findings.schema";
import { NotFoundError } from "@/server/errors";
import { downloadObject } from "@/server/integrations/storage";
import { createLogger } from "@/server/logger";
import { findDocumentForUser } from "@/server/modules/documents/documents.repository";
import { createComparisonImage } from "@/server/modules/documents/photo-metadata";

import type {
  CompareRoomInputType,
  ComparisonStateUpdate,
  ComparisonPlan,
  RoomResult,
} from "../comparison.state";
import { runOneAtATime } from "../serial-queue";

const logger = createLogger({ module: "compare-room-node" });

const COMPARISON_RATE_LIMIT_WAIT_MS = 50_000;
const COMPARISON_GROQ_ATTEMPTS = 3;
const COMPARISON_FAILURE_REASON = "The photos could not be compared. Please try again.";

async function loadImageUrl(userId: string, documentId: string): Promise<string> {
  const document = await findDocumentForUser(userId, documentId);
  if (!document) throw new NotFoundError();

  const image = await createComparisonImage(await downloadObject(document.storageKey));
  return `data:image/jpeg;base64,${image.toString("base64")}`;
}

function failedResult(plan: ComparisonPlan): RoomResult {
  return {
    comparisonId: plan.comparisonId,
    roomId: plan.roomId,
    roomName: plan.roomName,
    summary: "",
    findings: [],
    modelName: null,
    failureReason: COMPARISON_FAILURE_REASON,
  };
}

export async function compareRoom({
  userId,
  plan,
}: CompareRoomInputType): Promise<ComparisonStateUpdate> {
  try {
    const [moveInUrl, moveOutUrl] = await Promise.all([
      loadImageUrl(userId, plan.moveInDocumentId),
      loadImageUrl(userId, plan.moveOutDocumentId),
    ]);

    let modelName: string | null = null;
    const comparison = await runOneAtATime(() =>
      invokeStructured({
      tier: "vision",
      schema: photoComparisonSchema,
      schemaName: "photo_comparison",
      messages: [
        new SystemMessage(COMPARE_PHOTOS_SYSTEM_PROMPT),
        new HumanMessage({
          content: [
            { type: "text", text: `Room: ${plan.roomName}\nMOVE-IN photo:` },
            { type: "image_url", image_url: { url: moveInUrl } },
            { type: "text", text: "MOVE-OUT photo:" },
            { type: "image_url", image_url: { url: moveOutUrl } },
          ],
        }),
      ],
      kind: AiRunKind.COMPARE_PHOTOS,
      promptVersion: PROMPT_VERSION,
      subject: { userId, subjectType: "comparison", subjectId: plan.comparisonId },
      onModel: (model) => {
        modelName = model;
      },
      maxRateLimitWaitMs: COMPARISON_RATE_LIMIT_WAIT_MS,
      groqAttempts: COMPARISON_GROQ_ATTEMPTS,
      }),
    );

    return {
      roomResults: [
        {
          comparisonId: plan.comparisonId,
          roomId: plan.roomId,
          roomName: plan.roomName,
          summary: comparison.summary.trim(),
          findings: comparison.findings,
          modelName,
          failureReason: null,
        },
      ],
    };
  } catch (error) {
    logger.error(
      { err: error, event: "ai.compare_room_failed", comparisonId: plan.comparisonId },
      "Room comparison failed",
    );
    return { roomResults: [failedResult(plan)] };
  }
}
