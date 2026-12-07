import { z } from "zod";

import { ClaimStatus, ClaimType } from "@/generated/prisma/enums";
import { MAX_CLARIFICATION_ANSWER_CHARACTERS, MAX_LETTER_BODY_CHARACTERS } from "@/lib/constants";

export const MIN_ISSUE_DESCRIPTION_CHARACTERS = 10;
export const MAX_ISSUE_DESCRIPTION_CHARACTERS = 2000;

export const startClaimSchema = z
  .object({
    type: z.enum(ClaimType),
    itemId: z.string().min(1).optional(),
    caseId: z.string().min(1).optional(),
    issueDescription: z
      .string()
      .trim()
      .min(MIN_ISSUE_DESCRIPTION_CHARACTERS)
      .max(MAX_ISSUE_DESCRIPTION_CHARACTERS),
    recipientEmail: z.email().optional(),
  })
  .superRefine((claim, context) => {
    const isDepositDispute = claim.type === ClaimType.DEPOSIT_DISPUTE;

    if (isDepositDispute && !claim.caseId) {
      context.addIssue({ code: "custom", path: ["caseId"], message: "A deposit dispute needs a case." });
    }
    if (!isDepositDispute && !claim.itemId) {
      context.addIssue({ code: "custom", path: ["itemId"], message: "This claim type needs an item." });
    }
  });

export type StartClaimInput = z.infer<typeof startClaimSchema>;

export const submitClarificationSchema = z.object({
  claimId: z.string().min(1),
  answer: z.string().trim().min(1).max(MAX_CLARIFICATION_ANSWER_CHARACTERS),
});

export type SubmitClarificationInput = z.infer<typeof submitClarificationSchema>;

export const decideClaimSchema = z.object({
  claimId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
  recipientEmail: z.email().optional(),
});

export const editDraftSchema = z.object({
  claimId: z.string().min(1),
  body: z.string().trim().min(20).max(MAX_LETTER_BODY_CHARACTERS),
});

export type DecideClaimInput = z.infer<typeof decideClaimSchema>;
export type EditDraftInput = z.infer<typeof editDraftSchema>;

export const listClaimsQuerySchema = z.object({
  status: z.enum(ClaimStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).optional(),
});

export const clarifyBodySchema = z.object({
  answer: submitClarificationSchema.shape.answer,
});

export const decisionBodySchema = z.object({
  decision: z.enum(["approve", "reject"]),
  recipientEmail: z.email().optional(),
});

export const editBodySchema = z.object({
  body: editDraftSchema.shape.body,
});

export type ListClaimsQuery = z.infer<typeof listClaimsQuerySchema>;
