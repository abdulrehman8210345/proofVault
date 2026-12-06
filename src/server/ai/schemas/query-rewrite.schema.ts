import { z } from "zod";

export const queryRewriteSchema = z.object({
  query: z.string().describe("A different search phrase, using other likely words from the documents."),
});

export type QueryRewrite = z.infer<typeof queryRewriteSchema>;
