import { z } from "zod";

import { EvidenceEventType } from "@/generated/prisma/enums";
import { MAX_DISPLAY_NAME_CHARACTERS } from "@/lib/constants";

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(MAX_DISPLAY_NAME_CHARACTERS),
    timezone: z.string().refine(isValidTimeZone, "Unknown time zone."),
    emailRemindersEnabled: z.boolean(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Nothing to update.");

export const detectTimeZoneSchema = z.object({
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone."),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const evidenceReportQuerySchema = z
  .object({ caseId: z.string().min(1).optional(), itemId: z.string().min(1).optional() })
  .refine((value) => Boolean(value.caseId) !== Boolean(value.itemId), "Provide either caseId or itemId.");

export const listTimelineQuerySchema = z.object({
  type: z.enum(EvidenceEventType).optional(),
  beforeSeq: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type ListTimelineQuery = z.infer<typeof listTimelineQuerySchema>;
