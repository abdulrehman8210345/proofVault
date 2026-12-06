import { z } from "zod";

export const ineligibleExplanationSchema = z.object({
  summary: z
    .string()
    .describe("Two to four plain sentences explaining why the claim does not look eligible."),
  alternatives: z
    .array(z.string())
    .describe("Up to three realistic next steps the person could take instead."),
});

export type IneligibleExplanation = z.infer<typeof ineligibleExplanationSchema>;
