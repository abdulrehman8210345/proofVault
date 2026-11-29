import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@/env";

export const GENESIS_HASH = "GENESIS";

export function canonicalize(value: unknown): string {
  if (value === null) return "null";
  if (value instanceof Date) return JSON.stringify(value.toISOString());

  switch (typeof value) {
    case "string":
    case "boolean":
      return JSON.stringify(value);
    case "number":
      if (!Number.isFinite(value)) throw new Error("Cannot canonicalize a non-finite number");
      return JSON.stringify(value);
    case "object": {
      if (Array.isArray(value)) {
        return `[${value.map((item) => (item === undefined ? "null" : canonicalize(item))).join(",")}]`;
      }

      const entries = Object.entries(value as Record<string, unknown>)
        .filter(([, entryValue]) => entryValue !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : 1));

      return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${canonicalize(entryValue)}`).join(",")}}`;
    }
    default:
      throw new Error(`Cannot canonicalize a value of type ${typeof value}`);
  }
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function hashPayload(payload: unknown): string {
  return sha256Hex(canonicalize(payload));
}

export type EventHashInput = {
  prevHash: string;
  seq: number;
  type: string;
  subjectType: string;
  subjectId: string;
  payloadHash: string;
  occurredAt: Date;
};

export function computeEventHash(input: EventHashInput): string {
  return sha256Hex(
    canonicalize([
      input.prevHash,
      input.seq,
      input.type,
      input.subjectType,
      input.subjectId,
      input.payloadHash,
      input.occurredAt,
    ]),
  );
}

export function signEventHash(eventHash: string): string {
  return createHmac("sha256", env.EVIDENCE_SIGNING_SECRET).update(eventHash).digest("hex");
}

export function isSignatureValid(eventHash: string, signature: string): boolean {
  const expected = Buffer.from(signEventHash(eventHash), "hex");
  const actual = Buffer.from(signature, "hex");

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
