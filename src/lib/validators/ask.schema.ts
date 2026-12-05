import { z } from "zod";

export const MAX_QUESTION_CHARACTERS = 1000;

export const askScopeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ALL") }),
  z.object({ type: z.literal("ITEM"), id: z.string().min(1) }),
  z.object({ type: z.literal("CASE"), id: z.string().min(1) }),
]);

export const askQuestionSchema = z.object({
  question: z.string().trim().min(1).max(MAX_QUESTION_CHARACTERS),
  scope: askScopeSchema.default({ type: "ALL" }),
});

export const askRequestSchema = askQuestionSchema.extend({
  sessionId: z.string().min(1).optional(),
});

export type AskScope = z.infer<typeof askScopeSchema>;
export type AskQuestionInput = z.input<typeof askQuestionSchema>;
