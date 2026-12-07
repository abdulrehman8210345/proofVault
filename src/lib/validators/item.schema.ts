import { z } from "zod";

import { ItemStatus } from "@/generated/prisma/enums";
import { parseCalendarDate } from "@/lib/deadlines";

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();

export const updateItemSchema = z.object({
  itemId: z.string().min(1),
  name: z.string().trim().min(1).max(200).optional(),
  brand: optionalText(100),
  model: optionalText(100),
  serialNumber: optionalText(100),
  merchant: optionalText(200),
  notes: optionalText(2000),
  purchaseDate: z
    .string()
    .refine((value) => parseCalendarDate(value) !== null, "Must be a real date as YYYY-MM-DD")
    .nullable()
    .optional(),
  priceMinor: z.number().int().min(0).nullable().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, "Must be a 3-letter currency code")
    .optional(),
  warrantyMonths: z.number().int().min(1).max(600).nullable().optional(),
  returnWindowDays: z.number().int().min(1).max(3650).nullable().optional(),
  confirmReviewed: z.boolean().optional(),
});

export type UpdateItemInput = z.infer<typeof updateItemSchema>;

export const listItemsSchema = z.object({
  status: z.enum(ItemStatus).optional(),
  expiringWithinDays: z.number().int().min(1).max(365).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).optional(),
});

export const listItemsQuerySchema = z.object({
  status: z.enum(ItemStatus).optional(),
  expiringWithinDays: z.coerce.number().int().min(1).max(365).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().min(1).optional(),
});

export const createItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  brand: optionalText(100),
  model: optionalText(100),
  serialNumber: optionalText(100),
  merchant: optionalText(200),
  notes: optionalText(2000),
  purchaseDate: z
    .string()
    .refine((value) => parseCalendarDate(value) !== null, "Must be a real date as YYYY-MM-DD")
    .nullable()
    .optional(),
  priceMinor: z.number().int().min(0).nullable().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, "Must be a 3-letter currency code")
    .default("USD"),
  warrantyMonths: z.number().int().min(1).max(600).nullable().optional(),
  returnWindowDays: z.number().int().min(1).max(3650).nullable().optional(),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;

export const archiveItemSchema = z.object({
  itemId: z.string().min(1),
});

export type ListItemsInput = z.input<typeof listItemsSchema>;
export type ArchiveItemInput = z.infer<typeof archiveItemSchema>;
