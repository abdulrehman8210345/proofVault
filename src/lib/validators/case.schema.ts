import { z } from "zod";

import { CaseType, MovePhase } from "@/generated/prisma/enums";
import { parseCalendarDate } from "@/lib/deadlines";

const calendarDate = z
  .string()
  .refine((value) => parseCalendarDate(value) !== null, "Must be a real date as YYYY-MM-DD");

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();

const caseFields = {
  title: z.string().trim().min(1).max(200),
  counterpartyName: optionalText(200),
  counterpartyEmail: z.email().nullable().optional(),
  propertyAddress: optionalText(300),
  leaseStart: calendarDate.nullable().optional(),
  leaseEnd: calendarDate.nullable().optional(),
  depositAmountMinor: z.number().int().min(0).nullable().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, "Must be a 3-letter currency code")
    .optional(),
  notes: optionalText(2000),
};

function checkLeaseOrder(
  value: { leaseStart?: string | null; leaseEnd?: string | null },
  context: z.RefinementCtx,
) {
  if (value.leaseStart && value.leaseEnd && value.leaseEnd < value.leaseStart) {
    context.addIssue({ code: "custom", path: ["leaseEnd"], message: "The lease cannot end before it starts." });
  }
}

export const createCaseSchema = z
  .object({ type: z.enum(CaseType), ...caseFields })
  .superRefine(checkLeaseOrder);

export const updateCaseSchema = z
  .object({ caseId: z.string().min(1), ...z.object(caseFields).partial().shape })
  .superRefine(checkLeaseOrder);

export const addRoomSchema = z.object({
  caseId: z.string().min(1),
  name: z.string().trim().min(1).max(80),
});

export const deleteRoomSchema = z.object({ roomId: z.string().min(1) });

export const assignPhotoSchema = z.object({
  documentId: z.string().min(1),
  roomId: z.string().min(1),
  phase: z.enum(MovePhase),
});

export type CreateCaseInput = z.infer<typeof createCaseSchema>;
export type UpdateCaseInput = z.infer<typeof updateCaseSchema>;
export type AddRoomInput = z.infer<typeof addRoomSchema>;
export type AssignPhotoInput = z.infer<typeof assignPhotoSchema>;

export const requestComparisonSchema = z.object({
  caseId: z.string().min(1),
  roomIds: z.array(z.string().min(1)).min(1).max(30),
});

export const decideFindingSchema = z.object({
  findingId: z.string().min(1),
  decision: z.enum(["CONFIRMED", "REJECTED"]),
  note: z.string().trim().max(1000).optional(),
});

export type RequestComparisonInput = z.infer<typeof requestComparisonSchema>;
export type DecideFindingInput = z.infer<typeof decideFindingSchema>;
