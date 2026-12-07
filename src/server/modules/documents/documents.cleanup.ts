import "server-only";

import {
  DocumentSource,
  DocumentStatus,
  EvidenceEventType,
  UsageMetric,
} from "@/generated/prisma/enums";
import {
  ABANDONED_UPLOAD_HOURS,
  LIFETIME_PERIOD_KEY,
  MAX_ABANDONED_UPLOADS_PER_RUN,
} from "@/lib/constants";
import { refundQuota } from "@/server/db/sql/refund-quota";
import { withTransaction } from "@/server/db/transaction";
import { deleteObject } from "@/server/integrations/storage";
import { createLogger } from "@/server/logger";
import { appendEvent, EVIDENCE_SUBJECT } from "@/server/modules/evidence/evidence.service";

import { findAbandonedUploads, markDocumentDeleted } from "./documents.repository";

const HOUR_MS = 60 * 60 * 1000;

export async function cleanupAbandonedUploads(now: Date = new Date()): Promise<{ cleaned: number }> {
  const olderThan = new Date(now.getTime() - ABANDONED_UPLOAD_HOURS * HOUR_MS);
  const abandoned = await findAbandonedUploads(olderThan, MAX_ABANDONED_UPLOADS_PER_RUN);
  const logger = createLogger({ module: "documents-cleanup" });
  let cleaned = 0;

  for (const document of abandoned) {
    const claimed = await withTransaction(async (tx) => {
      const marked = await markDocumentDeleted(
        document.userId,
        document.id,
        [DocumentStatus.PENDING_UPLOAD],
        tx,
      );
      if (!marked) return false;

      await appendEvent(
        {
          userId: document.userId,
          type: EvidenceEventType.DOCUMENT_DELETED,
          subjectType: EVIDENCE_SUBJECT.DOCUMENT,
          subjectId: document.id,
          payload: { documentId: document.id, sha256: document.sha256, reason: "upload_abandoned" },
        },
        tx,
      );
      return true;
    });
    if (!claimed) continue;

    if (document.source === DocumentSource.UPLOAD) {
      await refundQuota({
        userId: document.userId,
        metric: UsageMetric.DOCUMENTS,
        periodKey: LIFETIME_PERIOD_KEY,
        amount: 1,
      });
    }

    await deleteObject(document.storageKey).catch((error: unknown) =>
      logger.error(
        { err: error, event: "documents.abandoned_file_not_deleted" },
        "Could not delete the abandoned file",
      ),
    );
    cleaned += 1;
  }

  return { cleaned };
}
