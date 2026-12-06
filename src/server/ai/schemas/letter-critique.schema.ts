import { z } from "zod";

export const letterCritiqueSchema = z.object({
  verdict: z
    .enum(["PASS", "FAIL"])
    .describe("PASS only when every factual statement in the letter is supported."),
  issues: z
    .array(
      z.object({
        statement: z.string().describe("The exact statement from the letter that has a problem."),
        problem: z
          .string()
          .describe("Why it is a problem: invented, contradicted by the facts, or overclaimed."),
      }),
    )
    .describe("Every problem found. Empty when the verdict is PASS."),
});

export type LetterCritiqueOutput = z.infer<typeof letterCritiqueSchema>;
