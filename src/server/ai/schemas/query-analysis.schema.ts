import { z } from "zod";

export const queryAnalysisSchema = z.object({
  standaloneQuestion: z
    .string()
    .describe("The question rewritten so it makes sense on its own, using the earlier messages."),
  needsDateFacts: z
    .boolean()
    .describe("True when the answer depends on today's date or on how much time is left."),
  itemMention: z
    .string()
    .optional()
    .describe("The product the question is about, if one is named. Leave out if none."),
});

export type QueryAnalysis = z.infer<typeof queryAnalysisSchema>;
