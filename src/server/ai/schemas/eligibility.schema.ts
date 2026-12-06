import { z } from "zod";

import { Eligibility } from "@/generated/prisma/enums";

export const eligibilityAssessmentSchema = z.object({
  verdict: z
    .enum([Eligibility.ELIGIBLE, Eligibility.NOT_ELIGIBLE, Eligibility.UNCERTAIN])
    .describe("ELIGIBLE, NOT_ELIGIBLE, or UNCERTAIN when the information is missing or unclear."),
  reasons: z
    .array(
      z.object({
        statement: z.string().describe("One short sentence giving a reason for the verdict."),
        sourceMarkers: z
          .array(z.string())
          .describe("Markers such as S1 of the sources behind this reason. Empty if it rests only on the facts."),
      }),
    )
    .describe("The reasons behind the verdict, most important first."),
  missingInformation: z
    .array(z.string())
    .describe("Short descriptions of what is needed to decide. Empty when the verdict is clear."),
  suggestedQuestionForUser: z
    .string()
    .optional()
    .describe("One short question to ask the user when the verdict is UNCERTAIN."),
});

export type EligibilityAssessment = z.infer<typeof eligibilityAssessmentSchema>;
