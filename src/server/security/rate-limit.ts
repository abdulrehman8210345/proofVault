import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "@/env";
import { RateLimitError } from "@/server/errors";
import { createLogger } from "@/server/logger";

const logger = createLogger({ module: "rate-limit" });

const WINDOW_SECONDS = 60;

export const RATE_LIMITS = {
  UPLOAD_SIGN: 30,
  ASK: 10,
  START_CLAIM: 5,
  COMPARISON: 5,
  MUTATION: 60,
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

type RateLimitDecision = { allowed: boolean; retryAfterSeconds: number };

type Limiter = (key: string) => Promise<RateLimitDecision>;

function createUpstashLimiter(redis: Redis, action: RateLimitAction): Limiter {
  const ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(RATE_LIMITS[action], `${WINDOW_SECONDS} s`),
    prefix: `proofvault:rl:${action}`,
  });

  return async (key) => {
    const result = await ratelimit.limit(key);
    return {
      allowed: result.success,
      retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  };
}

function createMemoryLimiter(action: RateLimitAction): Limiter {
  const hitsByKey = new Map<string, number[]>();
  const windowMs = WINDOW_SECONDS * 1000;

  return async (key) => {
    const now = Date.now();
    const hits = (hitsByKey.get(key) ?? []).filter((time) => now - time < windowMs);

    if (hits.length >= RATE_LIMITS[action]) {
      hitsByKey.set(key, hits);
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000)) };
    }

    hits.push(now);
    hitsByKey.set(key, hits);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

let redisClient: Redis | null | undefined;
const limiters = new Map<RateLimitAction, Limiter>();

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    redisClient = new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN });
  } else {
    redisClient = null;
    logger.warn(
      { event: "rate_limit.memory_fallback" },
      "Upstash is not configured. Using a per-instance in-memory rate limiter.",
    );
  }
  return redisClient;
}

function getLimiter(action: RateLimitAction): Limiter {
  const existing = limiters.get(action);
  if (existing) return existing;

  const redis = getRedis();
  const limiter = redis ? createUpstashLimiter(redis, action) : createMemoryLimiter(action);
  limiters.set(action, limiter);
  return limiter;
}

export async function enforceRateLimit(userId: string, action: RateLimitAction): Promise<void> {
  let decision: RateLimitDecision;

  try {
    decision = await getLimiter(action)(userId);
  } catch (error) {
    logger.error({ err: error, event: "rate_limit.backend_failed", action }, "Rate limiter failed");
    return;
  }

  if (!decision.allowed) throw new RateLimitError(undefined, decision.retryAfterSeconds);
}
