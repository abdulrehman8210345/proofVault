import { z } from "zod";

export const relevanceGradeSchema = z.object({
  relevantNumbers: z
    .array(z.number())
    .describe("The numbers of the passages that help answer the question. Empty if none do."),
});

export type RelevanceGrade = z.infer<typeof relevanceGradeSchema>;
