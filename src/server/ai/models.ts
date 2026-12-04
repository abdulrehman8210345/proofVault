import "server-only";

import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";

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

function createGroqModel(apiKey: string, model: string, options: ChatModelOptions) {
  return new ChatGroq({
    apiKey,
    model,
    temperature: options.temperature ?? 0,
    maxTokens: options.maxOutputTokens,
  });
}

export function getGroqChatModel(options: ChatModelOptions = {}) {
  if (!env.GROQ_API_KEY) return null;
  return createGroqModel(env.GROQ_API_KEY, env.GROQ_CHAT_MODEL, options);
}

export function getGroqFastModel(options: ChatModelOptions = {}) {
  if (!env.GROQ_API_KEY) return null;
  return createGroqModel(env.GROQ_API_KEY, env.GROQ_FAST_MODEL, options);
}

export function getEmbeddings() {
  return new GoogleGenerativeAIEmbeddings({
    apiKey: env.GOOGLE_API_KEY,
    model: env.GEMINI_EMBEDDING_MODEL,
    outputDimensionality: env.EMBEDDING_DIMENSIONS,
  });
}
