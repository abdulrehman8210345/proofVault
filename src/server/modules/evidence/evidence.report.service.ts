import "server-only";

import { createHash } from "node:crypto";

import { EvidenceEventType } from "@/generated/prisma/enums";
import { renderEvidenceReportPdf } from "@/server/integrations/pdf/evidence-report.pdf";
import { sanitizeFilename } from "@/server/integrations/storage-key";
import { enforceRateLimit } from "@/server/security/rate-limit";

import { buildReportData, type ReportSubject } from "./evidence.report";
import { appendEvent, EVIDENCE_SUBJECT } from "./evidence.service";

export type GeneratedReport = {
  pdf: Buffer;
  filename: string;
};

export async function generateEvidenceReport(
  userId: string,
  subject: ReportSubject,
): Promise<GeneratedReport> {
  await enforceRateLimit(userId, "MUTATION");

  const data = await buildReportData(userId, subject);
  const pdf = await renderEvidenceReportPdf(data);

  await appendEvent({
    userId,
    type: EvidenceEventType.REPORT_GENERATED,
    subjectType: subject.type === "CASE" ? EVIDENCE_SUBJECT.CASE : EVIDENCE_SUBJECT.ITEM,
    subjectId: subject.id,
    payload: {
      subjectType: subject.type,
      subjectId: subject.id,
      reportSha256: createHash("sha256").update(pdf).digest("hex"),
    },
  });

  return { pdf, filename: sanitizeFilename(`evidence-report-${data.subject.title}.pdf`) };
}
