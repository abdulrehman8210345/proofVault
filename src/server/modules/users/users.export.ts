import "server-only";

import { PassThrough } from "node:stream";
import { once } from "node:events";

import { Zip, ZipDeflate, ZipPassThrough } from "fflate";

import { DocumentStatus } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/client";
import { NotFoundError } from "@/server/errors";
import { getObjectStream, uploadStream } from "@/server/integrations/storage";
import { sanitizeFilename } from "@/server/integrations/storage-key";

export const EXPORT_CONTENT_TYPE = "application/zip";

export function buildExportKey(userId: string, exportId: string): string {
  return `u/${userId}/exports/${exportId}.zip`;
}

async function collectUserData(userId: string) {
  const [
    user,
    cases,
    items,
    documents,
    claims,
    comparisons,
    reminders,
    evidenceEvents,
    purchases,
    creditLedger,
    usageCounters,
    inboundEmails,
    askSessions,
    aiRuns,
  ] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        timezone: true,
        emailRemindersEnabled: true,
        createdAt: true,
      },
    }),
    prisma.case.findMany({ where: { userId }, include: { rooms: true } }),
    prisma.item.findMany({ where: { userId } }),
    prisma.document.findMany({ where: { userId } }),
    prisma.claim.findMany({ where: { userId }, include: { revisions: true, documents: true } }),
    prisma.photoComparison.findMany({ where: { userId }, include: { findings: true } }),
    prisma.reminder.findMany({ where: { userId } }),
    prisma.evidenceEvent.findMany({ where: { userId }, orderBy: { seq: "asc" } }),
    prisma.purchase.findMany({ where: { userId } }),
    prisma.creditLedger.findMany({ where: { userId } }),
    prisma.usageCounter.findMany({ where: { userId } }),
    prisma.inboundEmail.findMany({ where: { userId } }),
    prisma.askSession.findMany({ where: { userId }, include: { messages: true } }),
    prisma.aiRun.findMany({
      where: { userId },
      select: {
        kind: true,
        provider: true,
        model: true,
        status: true,
        inputTokens: true,
        outputTokens: true,
        latencyMs: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    profile: user,
    cases,
    items,
    documents,
    claims,
    photoComparisons: comparisons,
    reminders,
    evidenceEvents,
    purchases,
    creditLedger,
    usageCounters,
    inboundEmails,
    askSessions,
    aiRuns,
  };
}

type ZipWriter = {
  addJson(path: string, value: unknown): void;
  addStream(path: string, source: AsyncIterable<unknown>): Promise<void>;
  finish(): void;
};

function createZipWriter(out: PassThrough): ZipWriter {
  let needsDrain = false;
  const zip = new Zip((error, chunk, final) => {
    if (error) {
      out.destroy(error);
      return;
    }
    needsDrain = !out.write(chunk) || needsDrain;
    if (final) out.end();
  });

  return {
    addJson(path, value) {
      const file = new ZipDeflate(path, { level: 6 });
      zip.add(file);
      file.push(new TextEncoder().encode(JSON.stringify(value, null, 2)), true);
    },
    async addStream(path, source) {
      const file = new ZipPassThrough(path);
      zip.add(file);
      for await (const chunk of source) {
        file.push(new Uint8Array(chunk as Uint8Array), false);
        if (needsDrain) {
          needsDrain = false;
          await once(out, "drain");
        }
      }
      file.push(new Uint8Array(0), true);
    },
    finish() {
      zip.end();
    },
  };
}

export type ExportSummary = {
  key: string;
  fileCount: number;
  missingFiles: string[];
};

export async function buildUserExport(userId: string, exportId: string): Promise<ExportSummary> {
  const key = buildExportKey(userId, exportId);
  const data = await collectUserData(userId);

  const out = new PassThrough();
  const upload = uploadStream(key, out, EXPORT_CONTENT_TYPE);
  const writer = createZipWriter(out);

  try {
    const files = data.documents.filter(
      (document) => document.status !== DocumentStatus.PENDING_UPLOAD && !document.deletedAt,
    );
    const missingFiles: string[] = [];
    let fileCount = 0;

    for (const [name, value] of Object.entries(data)) writer.addJson(`data/${name}.json`, value);

    for (const document of files) {
      const path = `files/${document.id}-${sanitizeFilename(document.originalFilename)}`;
      try {
        await writer.addStream(path, await getObjectStream(document.storageKey));
        fileCount += 1;
      } catch (error) {
        if (!(error instanceof NotFoundError)) throw error;
        missingFiles.push(document.originalFilename);
      }
    }

    writer.addJson("manifest.json", {
      generatedAt: new Date().toISOString(),
      fileCount,
      missingFiles,
      documents: files.map((document) => ({
        id: document.id,
        filename: document.originalFilename,
        sha256: document.sha256,
      })),
    });
    writer.finish();
    await upload;

    return { key, fileCount, missingFiles };
  } catch (error) {
    out.destroy();
    await upload.catch(() => undefined);
    throw error;
  }
}
