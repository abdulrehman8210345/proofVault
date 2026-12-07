import "server-only";

import { MIN_FINDING_CONFIDENCE } from "@/lib/constants";
import type { PhotoFinding } from "@/server/ai/schemas/photo-findings.schema";

import type { ComparisonStateType, ComparisonStateUpdate, RoomResult } from "../comparison.state";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function isValidRegion(region: PhotoFinding["regionHint"]): boolean {
  if (!region) return false;

  const { x, y, width, height } = region;
  const fractions = [x, y, width, height];
  return (
    fractions.every((value) => Number.isFinite(value) && value >= 0 && value <= 1) &&
    width > 0 &&
    height > 0 &&
    x + width <= 1.01 &&
    y + height <= 1.01
  );
}

function normalizeArea(area: string): string {
  return area.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function cleanFindings(findings: PhotoFinding[]): PhotoFinding[] {
  const bestByKey = new Map<string, PhotoFinding>();

  for (const finding of findings) {
    if (!finding.visibleInBothPhotos) continue;

    const confidence = clamp01(finding.confidence);
    if (confidence < MIN_FINDING_CONFIDENCE) continue;

    const cleaned: PhotoFinding = {
      ...finding,
      area: finding.area.trim(),
      description: finding.description.trim(),
      confidence,
      regionHint: isValidRegion(finding.regionHint) ? finding.regionHint : undefined,
    };

    const key = `${normalizeArea(cleaned.area)}|${cleaned.likelyCause}`;
    const current = bestByKey.get(key);
    if (!current || cleaned.confidence > current.confidence) bestByKey.set(key, cleaned);
  }

  return [...bestByKey.values()];
}

export function verifyResults(results: RoomResult[]): RoomResult[] {
  return results.map((result) =>
    result.failureReason ? result : { ...result, findings: cleanFindings(result.findings) },
  );
}

export function verifyFindings(state: ComparisonStateType): ComparisonStateUpdate {
  return { verified: verifyResults(state.roomResults) };
}
