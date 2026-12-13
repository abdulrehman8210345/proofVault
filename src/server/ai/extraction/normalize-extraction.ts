import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { parseCalendarDate } from "@/lib/deadlines";
import { parseAmountToMinorUnits } from "@/lib/money";

import type { LeaseExtraction } from "../schemas/lease-extraction.schema";
import type { ReceiptExtraction } from "../schemas/receipt-extraction.schema";
import type { WarrantyExtraction } from "../schemas/warranty-extraction.schema";

export type NormalizedExtraction = {
  fields: Prisma.InputJsonObject;
  confidence: number;
};

function clampConfidence(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function toValidIsoDate(value: string | undefined): string | null {
  return parseCalendarDate(value) ? (value ?? null) : null;
}

function hasUnreadableValue(original: string | undefined, parsed: unknown): boolean {
  return original !== undefined && parsed === null;
}

export function normalizeReceipt(raw: ReceiptExtraction): NormalizedExtraction {
  const purchaseDate = toValidIsoDate(raw.purchaseDate);
  const totalAmountMinor = parseAmountToMinorUnits(raw.totalAmount);

  const failedValidation =
    hasUnreadableValue(raw.purchaseDate, purchaseDate) ||
    hasUnreadableValue(raw.totalAmount, totalAmountMinor);

  const { merchant, purchaseDate: dateConfidence, totalAmount } = raw.fieldConfidence;
  const confidence = failedValidation
    ? 0
    : clampConfidence(Math.min(merchant, dateConfidence, totalAmount));

  return {
    confidence,
    fields: {
      merchant: raw.merchant ?? null,
      purchaseDate,
      currency: raw.currency ?? null,
      totalAmount: raw.totalAmount ?? null,
      totalAmountMinor,
      lineItems: raw.lineItems.map((item) => ({
        name: item.name,
        brand: item.brand ?? null,
        model: item.model ?? null,
        serialNumber: item.serialNumber ?? null,
        warrantyMonths: item.warrantyMonths ?? null,
        quantity: item.quantity ?? null,
        unitPrice: item.unitPrice ?? null,
        unitPriceMinor: parseAmountToMinorUnits(item.unitPrice),
      })),
      returnWindowDays: raw.returnWindowDays ?? null,
      warrantyMonths: raw.warrantyMonths ?? null,
      fieldConfidence: raw.fieldConfidence,
    },
  };
}

export function normalizeWarranty(raw: WarrantyExtraction): NormalizedExtraction {
  return {
    confidence: clampConfidence(raw.confidence),
    fields: {
      coverageSummary: raw.coverageSummary ?? null,
      exclusions: raw.exclusions,
      startDateRule: raw.startDateRule ?? null,
      durationMonths: raw.durationMonths ?? null,
      claimProcess: raw.claimProcess ?? null,
      contactEmail: raw.contactEmail ?? null,
      requiresProofOfPurchase: raw.requiresProofOfPurchase ?? null,
      sourcePages: raw.sourcePages.filter((page) => Number.isInteger(page) && page > 0),
    },
  };
}

export function normalizeLease(raw: LeaseExtraction): NormalizedExtraction {
  const leaseStart = toValidIsoDate(raw.leaseStart);
  const leaseEnd = toValidIsoDate(raw.leaseEnd);
  const depositAmountMinor = parseAmountToMinorUnits(raw.depositAmount);

  const failedValidation =
    hasUnreadableValue(raw.leaseStart, leaseStart) ||
    hasUnreadableValue(raw.leaseEnd, leaseEnd) ||
    hasUnreadableValue(raw.depositAmount, depositAmountMinor);

  return {
    confidence: failedValidation ? 0 : clampConfidence(raw.confidence),
    fields: {
      propertyAddress: raw.propertyAddress ?? null,
      leaseStart,
      leaseEnd,
      depositAmount: raw.depositAmount ?? null,
      depositAmountMinor,
      depositReturnDays: raw.depositReturnDays ?? null,
      permittedDeductions: raw.permittedDeductions,
    },
  };
}
