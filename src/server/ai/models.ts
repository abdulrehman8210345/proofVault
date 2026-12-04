import "server-only";

import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

import { env } from "@/env";

type ChatModelOptions = {
  temperature?: number;
  maxOutputTokens?: number;
};

function createChatModel(model: string, options: ChatModelOptions) {
  return new ChatGoogleGenerativeAI({
    apiKey: env.GOOGLE_API_KEY,
    model,
    temperature: options.temperature ?? 0,
    maxOutputTokens: options.maxOutputTokens,
  });
}

export function getChatModel(options: ChatModelOptions = {}) {
  return createChatModel(env.GEMINI_CHAT_MODEL, options);
}

export function getFastModel(options: ChatModelOptions = {}) {
  return createChatModel(env.GEMINI_FAST_MODEL, options);
}

export function getVisionModel(options: ChatModelOptions = {}) {
  return createChatModel(env.GEMINI_VISION_MODEL, options);
}

export function getEmbeddings() {
  return new GoogleGenerativeAIEmbeddings({
    apiKey: env.GOOGLE_API_KEY,
    model: env.GEMINI_EMBEDDING_MODEL,
    outputDimensionality: env.EMBEDDING_DIMENSIONS,
  });
}
