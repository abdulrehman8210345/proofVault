import "server-only";

import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";

import { env } from "@/env";
import { EMBEDDING_DIMENSIONS } from "@/lib/constants";

const PROVIDER_MAX_RETRIES = 1;

type ChatModelOptions = {
  temperature?: number;
  maxOutputTokens?: number;
};

function createGeminiModel(model: string, options: ChatModelOptions) {
  return new ChatGoogleGenerativeAI({
    apiKey: env.GOOGLE_API_KEY,
    model,
    temperature: options.temperature ?? 0,
    maxOutputTokens: options.maxOutputTokens,
    maxRetries: PROVIDER_MAX_RETRIES,
  });
}

export function getReasoningModel(options: ChatModelOptions = {}) {
  return createGeminiModel(env.GEMINI_CHAT_MODEL, options);
}

export function getFastModel(options: ChatModelOptions = {}) {
  return createGeminiModel(env.GEMINI_FAST_MODEL, options);
}

export function getVisionModel(options: ChatModelOptions = {}) {
  return createGeminiModel(env.GEMINI_VISION_MODEL, options);
}

function createGroqModel(model: string, options: ChatModelOptions) {
  if (!env.GROQ_API_KEY) return null;

  return new ChatGroq({
    apiKey: env.GROQ_API_KEY,
    model,
    temperature: options.temperature ?? 0,
    maxTokens: options.maxOutputTokens,
    maxRetries: PROVIDER_MAX_RETRIES,
  });
}

export function getGroqFallbackModel(options: ChatModelOptions = {}) {
  return createGroqModel(env.GROQ_MODEL, options);
}

export function getGroqVisionFallbackModel(options: ChatModelOptions = {}) {
  return createGroqModel(env.GROQ_VISION_MODEL, options);
}

export function getEmbeddings() {
  return new GoogleGenerativeAIEmbeddings({
    apiKey: env.GOOGLE_API_KEY,
    model: env.GEMINI_EMBEDDING_MODEL,
    outputDimensionality: EMBEDDING_DIMENSIONS,
    stripNewLines: false,
    maxRetries: PROVIDER_MAX_RETRIES,
  });
}
