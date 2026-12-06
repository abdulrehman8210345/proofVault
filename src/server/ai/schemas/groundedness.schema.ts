import { z } from "zod";

export const groundednessSchema = z.object({
  verdict: z
    .enum(["SUPPORTED", "PARTLY_SUPPORTED", "UNSUPPORTED"])
    .describe("Whether the sources and facts support every statement in the answer."),
  unsupportedClaims: z
    .array(z.string())
    .describe("Each statement from the answer that the sources and facts do not support."),
});

export type Groundedness = z.infer<typeof groundednessSchema>;
