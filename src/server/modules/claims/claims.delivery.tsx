import "server-only";

import { createHash } from "node:crypto";

import {
  ClaimStatus,
  DocumentKind,
  DocumentSource,
  DocumentStatus,
  EvidenceEventType,
} from "@/generated/prisma/enums";
import { MAX_CLAIM_ATTACHMENT_BYTES } from "@/lib/constants";
import { withTransaction } from "@/server/db/transaction";
import { ConflictError, NotFoundError } from "@/server/errors";
import { sendEmail } from "@/server/integrations/email/email.service";
import { ClaimLetterEmail } from "@/server/integrations/email/templates/claim-letter";
import { renderClaimLetterPdf } from "@/server/integrations/pdf/claim-letter.pdf";
import { downloadObject, putObject } from "@/server/integrations/storage";
import { buildStorageKey } from "@/server/integrations/storage-key";
import {
  createSystemDocument,
  findDocumentForUser,
  listDocumentsForScope,
} from "@/server/modules/documents/documents.repository";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";
import { findUserContact } from "@/server/modules/users/users.repository";

import {
  findClaimForUser,
  markClaimSent,
  saveLetterDocument,
} from "./claims.repository";

const LETTER_FILENAME = "claim-letter.pdf";
const PDF_MIME_TYPE = "application/pdf";

export type PreparedLetter = {
  documentId: string;
  attachmentCount: number;
};

export type SentClaimEmail = {
  messageId: string | null;
  alreadySent: boolean;
  attachmentCount: number;
};

type ApprovedClaim = NonNullable<Awaited<ReturnType<typeof findClaimForUser>>> & {
  finalBody: string;
  draftSubject: string;
};

async function loadApprovedClaim(userId: string, claimId: string): Promise<ApprovedClaim> {
  const claim = await findClaimForUser(userId, claimId);
  if (!claim) throw new NotFoundError();

  const isDeliverable = claim.status === ClaimStatus.APPROVED || claim.status === ClaimStatus.SENT;
  if (!isDeliverable || !claim.finalBody || !claim.draftSubject) {
    throw new ConflictError("This claim has no approved letter to send.");
  }

  return claim as ApprovedClaim;
}

async function selectEvidenceDocuments(userId: string, claim: ApprovedClaim) {
  const documents = await listDocumentsForScope(userId, {
    itemId: claim.itemId,
    caseId: claim.caseId,
  });

  const selected: typeof documents = [];
  let totalBytes = 0;

  for (const document of documents) {
    if (document.kind === DocumentKind.LETTER_PDF) continue;
    if (totalBytes + document.sizeBytes > MAX_CLAIM_ATTACHMENT_BYTES) continue;

    selected.push(document);
    totalBytes += document.sizeBytes;
  }

  return selected;
}

function formatLetterDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function prepareClaimLetter(userId: string, claimId: string): Promise<PreparedLetter> {
  const claim = await loadApprovedClaim(userId, claimId);
  const evidence = await selectEvidenceDocuments(userId, claim);

  if (claim.letterDocumentId) {
    return { documentId: claim.letterDocumentId, attachmentCount: evidence.length };
  }

  const approvedAt = claim.approvedAt ?? new Date();
  const pdf = await renderClaimLetterPdf({
    subject: claim.draftSubject,
    body: claim.finalBody,
    dateLabel: formatLetterDate(approvedAt),
    attachmentNames: evidence.map((document) => document.originalFilename),
  });

  const documentId = `letter-${claimId}`;
  const storageKey = buildStorageKey({
    userId,
    documentId,
    filename: LETTER_FILENAME,
    date: approvedAt,
  });
  const sha256 = createHash("sha256").update(pdf).digest("hex");

  await putObject({ key: storageKey, body: pdf, contentType: PDF_MIME_TYPE });

  await withTransaction(async (tx) => {
    if (await findDocumentForUser(userId, documentId)) return;

    await createSystemDocument(
      {
        id: documentId,
        userId,
        itemId: claim.itemId,
        caseId: claim.caseId,
        kind: DocumentKind.LETTER_PDF,
        source: DocumentSource.SYSTEM,
        status: DocumentStatus.READY,
        originalFilename: LETTER_FILENAME,
        mimeType: PDF_MIME_TYPE,
        sizeBytes: pdf.length,
        storageKey,
        sha256,
        hashVerifiedAt: new Date(),
      },
      tx,
    );
    await saveLetterDocument(userId, claimId, documentId, tx);
    await appendEvent(
      {
        userId,
        type: EvidenceEventType.DOCUMENT_UPLOADED,
        subjectType: EVIDENCE_SUBJECT.DOCUMENT,
        subjectId: documentId,
        payload: { documentId, sha256, sizeBytes: pdf.length, mimeType: PDF_MIME_TYPE, claimId },
      },
      tx,
    );
  });

  return { documentId, attachmentCount: evidence.length };
}

export async function sendClaimEmail(userId: string, claimId: string): Promise<SentClaimEmail> {
  const claim = await loadApprovedClaim(userId, claimId);
  if (claim.status === ClaimStatus.SENT) {
    return { messageId: claim.resendMessageId, alreadySent: true, attachmentCount: 0 };
  }
  if (!claim.recipientEmail || !claim.letterDocumentId) {
    throw new ConflictError("This claim is missing its recipient or its letter.");
  }

  const [user, letter, evidence] = await Promise.all([
    findUserContact(userId),
    findDocumentForUser(userId, claim.letterDocumentId),
    selectEvidenceDocuments(userId, claim),
  ]);
  if (!user || !letter) throw new NotFoundError();

  const [letterBytes, evidenceFiles] = await Promise.all([
    downloadObject(letter.storageKey),
    Promise.all(
      evidence.map(async (document) => ({
        filename: document.originalFilename,
        content: await downloadObject(document.storageKey),
      })),
    ),
  ]);

  const attachments = [{ filename: LETTER_FILENAME, content: letterBytes }, ...evidenceFiles];

  const sent = await sendEmail({
    to: claim.recipientEmail,
    cc: user.email,
    replyTo: user.email,
    subject: claim.draftSubject,
    template: (
      <ClaimLetterEmail
        subject={claim.draftSubject}
        body={claim.finalBody}
        senderName={user.name ?? user.email}
        senderEmail={user.email}
      />
    ),
    attachments,
    idempotencyKey: `claim-send-${claimId}`,
  });

  return { messageId: sent.messageId, alreadySent: false, attachmentCount: attachments.length };
}

export async function recordClaimSent(
  userId: string,
  claimId: string,
  messageId: string | null,
): Promise<boolean> {
  const claim = await loadApprovedClaim(userId, claimId);

  return withTransaction(async (tx) => {
    const marked = await markClaimSent(userId, claimId, messageId, tx);
    if (!marked) return false;

    await appendEvent(
      {
        userId,
        type: EvidenceEventType.CLAIM_SENT,
        subjectType: EVIDENCE_SUBJECT.CLAIM,
        subjectId: claimId,
        payload: {
          claimId,
          messageId,
          recipientEmail: claim.recipientEmail,
          letterDocumentId: claim.letterDocumentId,
        },
      },
      tx,
    );

    return true;
  });
}
