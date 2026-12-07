import { z } from "zod";

export const LIKELY_CAUSES = [
  "NORMAL_WEAR",
  "DAMAGE",
  "CLEANLINESS",
  "MISSING_ITEM",
  "UNKNOWN",
] as const;

export const photoFindingSchema = z.object({
  area: z.string().describe("Where in the room the difference is, for example 'north wall' or 'sink'."),
  description: z.string().describe("What changed between the two photos, in one or two plain sentences."),
  severity: z.enum(["MINOR", "MODERATE", "MAJOR"]).describe("How serious the change looks."),
  likelyCause: z
    .enum(LIKELY_CAUSES)
    .describe("The most likely cause. Use UNKNOWN when the photos do not allow a judgement."),
  confidence: z.number().describe("How sure you are, from 0 (guessing) to 1 (certain)."),
  visibleInBothPhotos: z
    .boolean()
    .describe("True only if the same spot can be seen in both photos."),
  regionHint: z
    .object({
      x: z.number().describe("Left edge in the move-out photo, from 0 to 1."),
      y: z.number().describe("Top edge in the move-out photo, from 0 to 1."),
      width: z.number().describe("Width as a fraction of the photo, from 0 to 1."),
      height: z.number().describe("Height as a fraction of the photo, from 0 to 1."),
    })
    .optional()
    .describe("Where the difference is in the move-out photo. Leave out if unsure."),
});

export const photoComparisonSchema = z.object({
  summary: z.string().describe("One or two sentences on how the room compares overall."),
  findings: z.array(photoFindingSchema).describe("Every meaningful difference. Empty if none."),
});

export type PhotoFinding = z.infer<typeof photoFindingSchema>;
export type PhotoComparisonResult = z.infer<typeof photoComparisonSchema>;
