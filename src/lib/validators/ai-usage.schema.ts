import { z } from "zod";

export const MAX_AI_USAGE_DAYS = 90;

export const aiUsageQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(MAX_AI_USAGE_DAYS).default(30),
});

export type AiUsageQuery = z.infer<typeof aiUsageQuerySchema>;
