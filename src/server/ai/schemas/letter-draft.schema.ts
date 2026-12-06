import { z } from "zod";

export const letterDraftSchema = z.object({
  subject: z.string().describe("A short, specific subject line for the letter."),
  body: z
    .string()
    .describe("The full letter as plain text, from greeting to sign-off. No markdown."),
});

export type LetterDraftOutput = z.infer<typeof letterDraftSchema>;
