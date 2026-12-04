import "server-only";

import { HumanMessage } from "@langchain/core/messages";

import { createLogger } from "@/server/logger";
import { ProviderError } from "@/server/errors";

import { getVisionModel } from "../models";
import { OCR_PROMPT } from "../prompts/ocr.prompt";

const logger = createLogger({ module: "vision-ocr" });

export async function extractTextWithVision(bytes: Uint8Array, mimeType: string): Promise<string> {
  try {
    const response = await getVisionModel().invoke([
      new HumanMessage({
        content: [
          { type: "text", text: OCR_PROMPT },
          { type: "media", mimeType, data: Buffer.from(bytes).toString("base64") },
        ],
      }),
    ]);

    return response.text.trim();
  } catch (error) {
    logger.error({ err: error, event: "ai.vision_ocr_failed" }, "Vision OCR request failed");
    throw new ProviderError();
  }
}
