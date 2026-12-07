import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { env } from "@/env";
import {
  DocumentKind,
  DocumentSource,
  DocumentStatus,
  EvidenceEventType,
  InboundEmailStatus,
  UsageMetric,
} from "@/generated/prisma/enums";
import { LIFETIME_PERIOD_KEY, MAX_INBOUND_EMAIL_BYTES, MAX_INBOUND_EMAILS_PER_DAY } from "@/lib/constants";
import { consumeQuota } from "@/server/db/sql/consume-quota";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import { NotFoundError, ProviderError, ValidationError } from "@/server/errors";
import { inngest } from "@/server/inngest/client";
import { emailReceived } from "@/server/inngest/events";
import { downloadObject, putObject } from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import { createLogger } from "@/server/logger";
import { getDocumentLimit } from "@/server/modules/billing/billing.entitlements";
import { createSystemDocument } from "@/server/modules/documents/documents.repository";
import { readEmlSummary } from "@/server/modules/documents/eml-parser";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { verifyInboundSignature } from "@/server/security/webhook-verify";

import {
  countInboundEmailsSince,
  createInboundEmail,
  findInboundEmailByProviderId,
  findInboundEmailForUser,
  findInboundParentDocument,
  findUserByInboxToken,
  markInboundEmail,
  updateInboundEmailSummary,
} from "./inbound-email.repository";

const logger = createLogger({ module: "inbound-email" });

const EML_MIME_TYPE = "message/rfc822";
const ADDRESS_PREFIX = "u_";
const MAX_FILENAME_SUBJECT_LENGTH = 60;

export type IngestResult =
  | { outcome: "queued"; inboundEmailId: string }
  | { outcome: "duplicate"; inboundEmailId: string }
  | { outcome: "ignored"; reason: "unknown_recipient" | "daily_cap" };

export function buildInboxAddress(inboxToken: string): string | null {
  return env.INBOUND_EMAIL_DOMAIN ? `${ADDRESS_PREFIX}${inboxToken}@${env.INBOUND_EMAIL_DOMAIN}` : null;
}

export async function resolveUserFromRecipient(address: string): Promise<string | null> {
  const match = /^([^@\s]+)@([^@\s]+)$/.exec(address.trim().toLowerCase());
  if (!match || !env.INBOUND_EMAIL_DOMAIN) return null;

  const [, localPart, domain] = match;
  if (domain !== env.INBOUND_EMAIL_DOMAIN.toLowerCase() || !localPart.startsWith(ADDRESS_PREFIX)) {
    return null;
  }

  const user = await findUserByInboxToken(localPart.slice(ADDRESS_PREFIX.length));
  return user && !user.deletedAt ? user.id : null;
}

function startOfUtcDay(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

async function readBodyWithinLimit(request: Request): Promise<Buffer> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_INBOUND_EMAIL_BYTES) throw new ValidationError("The email is too large.");

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_INBOUND_EMAIL_BYTES) throw new ValidationError("The email is too large.");
  if (body.length === 0) throw new ValidationError("The email is empty.");
  return body;
}

async function queueProcessing(inboundEmailId: string, userId: string): Promise<void> {
  try {
    await inngest.send(emailReceived.create({ inboundEmailId, userId }));
  } catch (error) {
    logger.error({ err: error, event: "inbound_email.not_queued", inboundEmailId }, "Could not queue email");
    throw new ProviderError();
  }
}

export async function verifyAndIngestWebhook(request: Request): Promise<IngestResult> {
  const secret = env.INBOUND_EMAIL_WEBHOOK_SECRET;
  if (!secret) throw new ProviderError("Inbound email is not set up yet.");

  const body = await readBodyWithinLimit(request);

  const valid = verifyInboundSignature({
    secret,
    timestamp: request.headers.get("x-inbound-timestamp"),
    signature: request.headers.get("x-inbound-signature"),
    body,
  });
  if (!valid) throw new ValidationError("The webhook signature is invalid.");

  const userId = await resolveUserFromRecipient(request.headers.get("x-inbound-recipient") ?? "");
  if (!userId) {
    logger.warn({ event: "inbound_email.unknown_recipient" }, "Ignored email for an unknown address");
    return { outcome: "ignored", reason: "unknown_recipient" };
  }

  const messageId =
    request.headers.get("x-inbound-message-id")?.trim() ||
    createHash("sha256").update(body).digest("hex");
  const providerMessageId = `${messageId}:${userId}`;

  const existing = await findInboundEmailByProviderId(providerMessageId);
  if (existing) {
    if (existing.status === InboundEmailStatus.RECEIVED) await queueProcessing(existing.id, userId);
    return { outcome: "duplicate", inboundEmailId: existing.id };
  }

  if ((await countInboundEmailsSince(userId, startOfUtcDay())) >= MAX_INBOUND_EMAILS_PER_DAY) {
    logger.warn({ event: "inbound_email.daily_cap", userId }, "Daily inbound email cap reached");
    return { outcome: "ignored", reason: "daily_cap" };
  }

  const inboundEmailId = randomUUID();
  const rawStorageKey = buildStorageKey({ userId, documentId: inboundEmailId, filename: "message.eml" });
  await putObject({ key: rawStorageKey, body, contentType: EML_MIME_TYPE });

  const { created } = await createInboundEmail({
    id: inboundEmailId,
    userId,
    providerMessageId,
    fromAddress: request.headers.get("x-inbound-sender")?.slice(0, 300) ?? "",
    subject: "",
    receivedAt: new Date(),
    rawStorageKey,
  });

  if (!created) {
    const winner = await findInboundEmailByProviderId(providerMessageId);
    return { outcome: "duplicate", inboundEmailId: winner?.id ?? inboundEmailId };
  }

  await queueProcessing(inboundEmailId, userId);
  return { outcome: "queued", inboundEmailId };
}

function buildEmailFilename(subject: string): string {
  const trimmed = subject.replace(/\s+/g, " ").trim().slice(0, MAX_FILENAME_SUBJECT_LENGTH);
  return trimmed ? `Email - ${trimmed}.eml` : "Forwarded email.eml";
}

export async function processEmail(
  userId: string,
  inboundEmailId: string,
): Promise<{ documentId: string | null }> {
  const inbound = await findInboundEmailForUser(userId, inboundEmailId);
  if (!inbound) throw new NotFoundError();

  const already = await findInboundParentDocument(userId, inboundEmailId);
  if (already) return { documentId: already.id };

  const raw = await downloadObject(inbound.rawStorageKey);
  const summary = await readEmlSummary(raw);

  const quota = await consumeQuota({
    userId,
    metric: UsageMetric.DOCUMENTS,
    periodKey: LIFETIME_PERIOD_KEY,
    limit: await getDocumentLimit(userId),
  });
  if (!quota.allowed) {
    await updateInboundEmailSummary(inboundEmailId, {
      fromAddress: summary.from || inbound.fromAddress,
      subject: summary.subject,
      attachmentCount: summary.attachmentCount,
    });
    await markInboundEmail(inboundEmailId, InboundEmailStatus.IGNORED, "Document limit reached.");
    return { documentId: null };
  }

  const documentId = randomUUID();
  const sha256 = createHash("sha256").update(raw).digest("hex");

  try {
    await withTransaction(async (tx) => {
      await createSystemDocument(
        {
          id: documentId,
          userId,
          inboundEmailId,
          kind: DocumentKind.EMAIL,
          source: DocumentSource.EMAIL,
          status: DocumentStatus.UPLOADED,
          originalFilename: buildEmailFilename(summary.subject),
          mimeType: EML_MIME_TYPE,
          sizeBytes: raw.length,
          storageKey: inbound.rawStorageKey,
          sha256,
        },
        tx,
      );

      await appendEvent(
        {
          userId,
          type: EvidenceEventType.DOCUMENT_UPLOADED,
          subjectType: EVIDENCE_SUBJECT.DOCUMENT,
          subjectId: documentId,
          payload: { documentId, sha256, sizeBytes: raw.length, mimeType: EML_MIME_TYPE, inboundEmailId },
        },
        tx,
      );

      await updateInboundEmailSummary(
        inboundEmailId,
        {
          fromAddress: summary.from || inbound.fromAddress,
          subject: summary.subject,
          attachmentCount: summary.attachmentCount,
        },
        tx,
      );
      await markInboundEmail(inboundEmailId, InboundEmailStatus.PROCESSED, null, tx);
    });
  } catch (error) {
    await refundQuota({ userId, metric: UsageMetric.DOCUMENTS, periodKey: LIFETIME_PERIOD_KEY, amount: 1 });
    throw error;
  }

  return { documentId };
}

export async function failInboundEmail(inboundEmailId: string, reason: string): Promise<void> {
  await markInboundEmail(inboundEmailId, InboundEmailStatus.FAILED, reason);
}
