import { z } from "zod";

export const ISSUE_CATEGORIES = ["DEFECT", "DAMAGE", "WEAR", "MISSING_ITEM", "UNCLEAR"] as const;
export const PLAUSIBLE_REMEDIES = [
  "REPAIR",
  "REPLACEMENT",
  "REFUND",
  "DEPOSIT_REFUND",
  "NONE",
] as const;

export const issueAnalysisSchema = z.object({
  category: z
    .enum(ISSUE_CATEGORIES)
    .describe("What kind of problem the person describes, judged only from their words."),
  plausibleRemedy: z
    .enum(PLAUSIBLE_REMEDIES)
    .describe("The remedy that would normally fit this problem and claim type."),
  summary: z.string().describe("One neutral sentence restating the problem. Add no new facts."),
  confidence: z.number().describe("How sure you are, from 0 (guessing) to 1 (certain)."),
});

export type IssueAnalysis = z.infer<typeof issueAnalysisSchema>;
