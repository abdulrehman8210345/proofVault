import "server-only";

import { HumanMessage } from "@langchain/core/messages";

import { env } from "@/env";
import { AiProvider, AiRunKind } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS } from "@/lib/constants";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { trackAiRun, usageFromMessage, type AiRunSubject } from "../ai-runs";
import { getVisionModel } from "../models";
import { buildOcrPrompt, PROMPT_VERSION } from "../prompts/ocr-document.prompt";

const logger = createLogger({ module: "vision-ocr" });

type VisionOcrParams = {
  bytes: Uint8Array;
  mimeType: string;
  subject: AiRunSubject;
  includeDescription: boolean;
};

export async function extractTextWithVision({
  bytes,
  mimeType,
  subject,
  includeDescription,
}: VisionOcrParams): Promise<string> {
  try {
    return await trackAiRun(
      {
        ...subject,
        kind: AiRunKind.EXTRACT,
        provider: AiProvider.GEMINI,
        model: env.GEMINI_VISION_MODEL,
        promptVersion: PROMPT_VERSION,
      },
      async () => {
        const response = await getVisionModel().invoke(
          [
            new HumanMessage({
              content: [
                { type: "text", text: buildOcrPrompt(includeDescription) },
                { type: "media", mimeType, data: Buffer.from(bytes).toString("base64") },
              ],
            }),
          ],
          { timeout: AI_CALL_TIMEOUT_MS },
        );

        return { result: response.text.trim(), usage: usageFromMessage(response) };
      },
    );
  } catch (error) {
    logger.error({ err: error, event: "ai.vision_ocr_failed" }, "Vision OCR request failed");
    throw new ProviderError();
  }
}
