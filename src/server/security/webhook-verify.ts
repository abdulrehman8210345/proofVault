import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { INBOUND_SIGNATURE_TOLERANCE_MS } from "@/lib/constants";

type VerifyInboundSignatureParams = {
  secret: string;
  timestamp: string | null;
  signature: string | null;
  body: Uint8Array;
  now?: number;
};

export function signInboundPayload(secret: string, timestamp: string, body: Uint8Array): string {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.`)
    .update(body)
    .digest("hex");
  return `sha256=${digest}`;
}

export function verifyInboundSignature({
  secret,
  timestamp,
  signature,
  body,
  now = Date.now(),
}: VerifyInboundSignatureParams): boolean {
  if (!timestamp || !signature) return false;

  const sentAt = Number(timestamp);
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > INBOUND_SIGNATURE_TOLERANCE_MS) {
    return false;
  }

  const expected = Buffer.from(signInboundPayload(secret, timestamp, body));
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
}
