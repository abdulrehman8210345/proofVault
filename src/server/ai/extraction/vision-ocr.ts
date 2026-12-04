import "server-only";

import { HumanMessage } from "@langchain/core/messages";

import { env } from "@/env";
import { AiProvider, AiRunKind } from "@/generated/prisma/enums";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { getVisionModel } from "../models";
import { OCR_PROMPT, OCR_PROMPT_VERSION } from "../prompts/ocr.prompt";
import { trackAiRun, usageFromMessage, type AiRunSubject } from "../track-ai-run";

const logger = createLogger({ module: "vision-ocr" });

export async function extractTextWithVision(
  bytes: Uint8Array,
  mimeType: string,
  subject: AiRunSubject,
): Promise<string> {
  try {
    return await trackAiRun(
      {
        ...subject,
        kind: AiRunKind.EXTRACT,
        provider: AiProvider.GEMINI,
        model: env.GEMINI_VISION_MODEL,
        promptVersion: OCR_PROMPT_VERSION,
      },
      async () => {
        const response = await getVisionModel().invoke([
          new HumanMessage({
            content: [
              { type: "text", text: OCR_PROMPT },
              { type: "media", mimeType, data: Buffer.from(bytes).toString("base64") },
            ],
          }),
        ]);

        return { result: response.text.trim(), usage: usageFromMessage(response) };
      },
    );
  } catch (error) {
    logger.error({ err: error, event: "ai.vision_ocr_failed" }, "Vision OCR request failed");
    throw new ProviderError();
  }
}
