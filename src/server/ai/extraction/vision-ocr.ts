import "server-only";

import { HumanMessage, type BaseMessage } from "@langchain/core/messages";

import { env } from "@/env";
import { AiProvider, AiRunKind } from "@/generated/prisma/enums";
import { AI_CALL_TIMEOUT_MS } from "@/lib/constants";
import { ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { trackAiRun, usageFromMessage, type AiRunSubject } from "../ai-runs";
import { getGroqVisionFallbackModel, getVisionModel } from "../models";
import { buildOcrPrompt, PROMPT_VERSION } from "../prompts/ocr-document.prompt";

const logger = createLogger({ module: "vision-ocr" });

const GROQ_VISION_MAX_OUTPUT_TOKENS = 900;
const GROQ_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type VisionOcrParams = {
  bytes: Uint8Array;
  mimeType: string;
  subject: AiRunSubject;
  includeDescription: boolean;
};

type VisionAttempt = {
  provider: AiProvider;
  model: string;
  invoke: () => Promise<BaseMessage>;
};

function buildAttempts({ bytes, mimeType, includeDescription }: VisionOcrParams): VisionAttempt[] {
  const prompt = buildOcrPrompt(includeDescription);
  const base64 = Buffer.from(bytes).toString("base64");

  const attempts: VisionAttempt[] = [
    {
      provider: AiProvider.GEMINI,
      model: env.GEMINI_VISION_MODEL,
      invoke: () =>
        getVisionModel().invoke(
          [
            new HumanMessage({
              content: [
                { type: "text", text: prompt },
                { type: "media", mimeType, data: base64 },
              ],
            }),
          ],
          { timeout: AI_CALL_TIMEOUT_MS },
        ),
    },
  ];

  const groqModel = GROQ_IMAGE_MIME_TYPES.has(mimeType)
    ? getGroqVisionFallbackModel({ maxOutputTokens: GROQ_VISION_MAX_OUTPUT_TOKENS })
    : null;
  if (groqModel) {
    attempts.push({
      provider: AiProvider.GROQ,
      model: env.GROQ_VISION_MODEL,
      invoke: () =>
        groqModel.invoke(
          [
            new HumanMessage({
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } },
              ],
            }),
          ],
          { timeout: AI_CALL_TIMEOUT_MS },
        ),
    });
  }

  return attempts;
}

export async function extractTextWithVision(params: VisionOcrParams): Promise<string> {
  for (const attempt of buildAttempts(params)) {
    try {
      return await trackAiRun(
        {
          ...params.subject,
          kind: AiRunKind.EXTRACT,
          provider: attempt.provider,
          model: attempt.model,
          promptVersion: PROMPT_VERSION,
        },
        async () => {
          const response = await attempt.invoke();
          return { result: response.text.trim(), usage: usageFromMessage(response) };
        },
      );
    } catch (error) {
      logger.warn(
        { err: error, event: "ai.vision_provider_failed", provider: attempt.provider },
        "Vision OCR attempt failed",
      );
    }
  }

  logger.error({ event: "ai.vision_ocr_failed" }, "Vision OCR failed on every provider");
  throw new ProviderError();
}
